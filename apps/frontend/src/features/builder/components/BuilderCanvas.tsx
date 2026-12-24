'use client'
import { useEffect, useRef } from 'react'
import * as PIXI from 'pixi.js'
import { BUILDER_TILE_SIZE, ElementType, MapElement } from '@metaspace/shared'
import { useBuilderStore } from '../store/builderStore'

// PixiJS color per element type
const ELEMENT_COLORS: Record<ElementType, number> = {
  wall:   0x334155,
  floor:  0xcbd5e1,
  desk:   0x92400e,
  chair:  0x7c3aed,
  plant:  0x16a34a,
  door:   0xb45309,
  window: 0x38bdf8,
}

const T = BUILDER_TILE_SIZE // 16px

function drawGrid(g: PIXI.Graphics, width: number, height: number) {
  const totalW = width * T
  const totalH = height * T

  // Canvas background
  g.rect(0, 0, totalW, totalH)
  g.fill(0xfafafa)

  // Grid lines
  for (let x = 0; x <= width; x++) {
    g.moveTo(x * T, 0)
    g.lineTo(x * T, totalH)
  }
  for (let y = 0; y <= height; y++) {
    g.moveTo(0, y * T)
    g.lineTo(totalW, y * T)
  }
  g.stroke({ color: 0xd1d5db, width: 0.5 })

  // Border
  g.rect(0, 0, totalW, totalH)
  g.stroke({ color: 0x9ca3af, width: 1 })
}

function renderElements(layer: PIXI.Container, elements: MapElement[]) {
  layer.removeChildren()
  for (const el of elements) {
    const g = new PIXI.Graphics()
    const color = ELEMENT_COLORS[el.type as ElementType] ?? 0xaaaaaa
    g.rect(el.x * T, el.y * T, el.width * T - 1, el.height * T - 1)
    g.fill(color)
    layer.addChild(g)
  }
}

interface BuilderCanvasProps {
  spaceId: string
  spaceWidth: number  // tiles
  spaceHeight: number // tiles
}

export function BuilderCanvas({ spaceId, spaceWidth, spaceHeight }: BuilderCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<PIXI.Application | null>(null)
  const viewportRef = useRef<PIXI.Container | null>(null)
  const elementsLayerRef = useRef<PIXI.Container | null>(null)
  const ghostRef = useRef<PIXI.Graphics | null>(null)

  // Track current tile under cursor so right-click can find it without a closure
  const hoverTileRef = useRef({ x: -1, y: -1 })

  // ── Init PixiJS on mount ──────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return
    let destroyed = false
    const container = containerRef.current

    const app = new PIXI.Application()

    ;(async () => {
      await app.init({
        resizeTo: container,
        backgroundColor: 0xe5e7eb, // gray-200 outside the grid
        antialias: false,
      })

      if (destroyed) {
        app.destroy(true, { children: true })
        return
      }

      appRef.current = app
      container.appendChild(app.canvas)

      // Viewport container (pan + zoom transform)
      const viewport = new PIXI.Container()
      app.stage.addChild(viewport)
      viewportRef.current = viewport

      // Center the grid on initial load
      const containerW = container.clientWidth
      const containerH = container.clientHeight
      const gridW = spaceWidth * T
      const gridH = spaceHeight * T
      viewport.x = Math.max(20, (containerW - gridW) / 2)
      viewport.y = Math.max(20, (containerH - gridH) / 2)
      viewport.scale.set(1)

      // Sync to store (so toolbar zoom % is correct after centering)
      const store = useBuilderStore.getState()
      store.setPan(viewport.x, viewport.y)

      // Grid layer (drawn once)
      const grid = new PIXI.Graphics()
      drawGrid(grid, spaceWidth, spaceHeight)
      viewport.addChild(grid)

      // Elements layer (re-rendered on placedElements change)
      const elementsLayer = new PIXI.Container()
      viewport.addChild(elementsLayer)
      elementsLayerRef.current = elementsLayer
      // The saved elements usually arrive while PixiJS is still starting.
      renderElements(elementsLayer, useBuilderStore.getState().placedElements)

      // Ghost preview (updated on pointermove)
      const ghost = new PIXI.Graphics()
      ghost.alpha = 0.5
      viewport.addChild(ghost)
      ghostRef.current = ghost

      // Enable stage pointer events
      app.stage.eventMode = 'static'
      app.stage.hitArea = new PIXI.Rectangle(0, 0, 100_000, 100_000)

      // Pan state (middle-mouse drag)
      let isPanning = false
      let panStart = { x: 0, y: 0 }
      let panOrigin = { x: 0, y: 0 }

      // ── Pointer move: update ghost + handle pan ───────────────────────────
      app.stage.on('pointermove', (e: PIXI.FederatedPointerEvent) => {
        const vp = viewportRef.current!

        if (isPanning) {
          const dx = e.globalX - panStart.x
          const dy = e.globalY - panStart.y
          vp.x = panOrigin.x + dx
          vp.y = panOrigin.y + dy
          useBuilderStore.getState().setPan(vp.x, vp.y)
          return
        }

        const { selectedType } = useBuilderStore.getState()
        const worldX = (e.globalX - vp.x) / vp.scale.x
        const worldY = (e.globalY - vp.y) / vp.scale.y
        const tileX = Math.floor(worldX / T)
        const tileY = Math.floor(worldY / T)
        hoverTileRef.current = { x: tileX, y: tileY }

        const g = ghostRef.current!
        g.clear()
        if (
          selectedType &&
          tileX >= 0 && tileX < spaceWidth &&
          tileY >= 0 && tileY < spaceHeight
        ) {
          g.rect(tileX * T, tileY * T, T - 1, T - 1)
          g.fill({ color: ELEMENT_COLORS[selectedType], alpha: 0.5 })
        }
      })

      // ── Pointer down: place element or start pan ──────────────────────────
      app.stage.on('pointerdown', (e: PIXI.FederatedPointerEvent) => {
        if (e.button === 1) {
          // Middle-mouse → start pan
          isPanning = true
          panStart = { x: e.globalX, y: e.globalY }
          const vp = viewportRef.current!
          panOrigin = { x: vp.x, y: vp.y }
          return
        }

        if (e.button !== 0) return

        const { selectedType, placeElement } = useBuilderStore.getState()
        if (!selectedType) return

        const vp = viewportRef.current!
        const worldX = (e.globalX - vp.x) / vp.scale.x
        const worldY = (e.globalY - vp.y) / vp.scale.y
        const tileX = Math.floor(worldX / T)
        const tileY = Math.floor(worldY / T)

        if (tileX < 0 || tileX >= spaceWidth || tileY < 0 || tileY >= spaceHeight) return

        placeElement({
          id: crypto.randomUUID(),
          spaceId,
          type: selectedType,
          x: tileX,
          y: tileY,
          width: 1,
          height: 1,
        })
      })

      // ── Pointer up: end pan ───────────────────────────────────────────────
      app.stage.on('pointerup', (e: PIXI.FederatedPointerEvent) => {
        if (e.button === 1) isPanning = false
      })

      // ── Right-click: delete element at tile ───────────────────────────────
      const handleContextMenu = (e: MouseEvent) => {
        e.preventDefault()
        const vp = viewportRef.current!
        const rect = (app.canvas as HTMLCanvasElement).getBoundingClientRect()
        const worldX = (e.clientX - rect.left - vp.x) / vp.scale.x
        const worldY = (e.clientY - rect.top - vp.y) / vp.scale.y
        const tileX = Math.floor(worldX / T)
        const tileY = Math.floor(worldY / T)

        const { placedElements, deleteElement } = useBuilderStore.getState()
        const target = placedElements.find((el) => el.x === tileX && el.y === tileY)
        if (target) deleteElement(target.id)
      }

      // ── Scroll: zoom toward cursor ────────────────────────────────────────
      const handleWheel = (e: WheelEvent) => {
        e.preventDefault()
        const vp = viewportRef.current!
        const rect = (app.canvas as HTMLCanvasElement).getBoundingClientRect()
        const mouseX = e.clientX - rect.left
        const mouseY = e.clientY - rect.top

        const { zoom } = useBuilderStore.getState()
        const factor = e.deltaY > 0 ? 0.9 : 1.1
        const newZoom = Math.min(4, Math.max(0.5, zoom * factor))

        // Zoom toward cursor position
        const newPanX = mouseX - (mouseX - vp.x) * (newZoom / zoom)
        const newPanY = mouseY - (mouseY - vp.y) * (newZoom / zoom)

        vp.scale.set(newZoom)
        vp.x = newPanX
        vp.y = newPanY
        useBuilderStore.getState().setZoom(newZoom)
        useBuilderStore.getState().setPan(newPanX, newPanY)
      }

      const canvas = app.canvas as HTMLCanvasElement
      canvas.addEventListener('contextmenu', handleContextMenu)
      canvas.addEventListener('wheel', handleWheel, { passive: false })

      // Store cleanup fns so the return can reach them
      ;(app as PIXI.Application & { _cleanupDOM?: () => void })._cleanupDOM = () => {
        canvas.removeEventListener('contextmenu', handleContextMenu)
        canvas.removeEventListener('wheel', handleWheel)
      }
    })()

    return () => {
      destroyed = true
      if (appRef.current) {
        ;(appRef.current as PIXI.Application & { _cleanupDOM?: () => void })._cleanupDOM?.()
        appRef.current.destroy(true, { children: true })
        appRef.current = null
        viewportRef.current = null
        elementsLayerRef.current = null
        ghostRef.current = null
      }
    }
  }, [spaceId, spaceWidth, spaceHeight]) // re-init if space dimensions change

  // ── Mirror placedElements → PixiJS elements layer ─────────────────────────
  const placedElements = useBuilderStore((s) => s.placedElements)
  useEffect(() => {
    const layer = elementsLayerRef.current
    if (!layer) return
    renderElements(layer, placedElements)
  }, [placedElements])

  // ── Sync viewport transform when zoom/pan changes from store ──────────────
  // (covers toolbar undo/redo that restores pan, and keyboard shortcuts)
  const zoom = useBuilderStore((s) => s.zoom)
  const panX = useBuilderStore((s) => s.panX)
  const panY = useBuilderStore((s) => s.panY)
  useEffect(() => {
    const vp = viewportRef.current
    if (!vp) return
    vp.x = panX
    vp.y = panY
    vp.scale.set(zoom)
  }, [zoom, panX, panY])

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-hidden cursor-crosshair"
      style={{ userSelect: 'none' }}
    />
  )
}
