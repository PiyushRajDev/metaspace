'use client'

import { useEffect, useRef, useCallback } from 'react'
import * as PIXI from 'pixi.js'
import { Player, MapElement, TILE_SIZE, LERP_FACTOR } from '@metaspace/shared'
import { useGameSocket, GameSocketCallbacks } from '../hooks/useGameSocket'
import { usePlayerMovement } from '../hooks/usePlayerMovement'
import { useGameStore } from '../store/gameStore'

interface Props {
  spaceId: string
  spaceWidth: number
  spaceHeight: number
}

// Consistent color per player based on userId hash
function playerColor(userId: string): number {
  let hash = 0
  for (const c of userId) hash = (hash * 31 + c.charCodeAt(0)) >>> 0
  const palette = [0xe11d48, 0x0ea5e9, 0x16a34a, 0xca8a04, 0x7c3aed, 0xea580c, 0x0891b2]
  return palette[hash % palette.length]
}

type PlayerSprite = PIXI.Container & { targetX: number; targetY: number }

function makePlayerSprite(player: Player, isLocal: boolean): PlayerSprite {
  const container = new PIXI.Container() as PlayerSprite
  container.x = player.x * TILE_SIZE
  container.y = player.y * TILE_SIZE
  container.targetX = container.x
  container.targetY = container.y

  const color = playerColor(player.userId)
  const radius = TILE_SIZE / 2 - 2
  const cx = TILE_SIZE / 2
  const cy = TILE_SIZE / 2

  const body = new PIXI.Graphics()
  body.circle(cx, cy, radius)
  body.fill({ color })
  if (isLocal) {
    body.circle(cx, cy, radius)
    body.stroke({ color: 0xffffff, width: 2 })
  }

  const label = new PIXI.Text({
    text: (player.username[0] ?? '?').toUpperCase(),
    style: { fontSize: 13, fill: '#ffffff', fontWeight: 'bold' },
  })
  label.anchor.set(0.5)
  label.x = cx
  label.y = cy

  container.addChild(body)
  container.addChild(label)
  return container
}

const ELEMENT_COLORS: Record<string, number> = {
  wall:   0x334155,
  floor:  0xcbd5e1,
  desk:   0x92400e,
  chair:  0x7c3aed,
  plant:  0x16a34a,
  door:   0xb45309,
  window: 0x38bdf8,
}

function drawTileLayer(g: PIXI.Graphics, width: number, height: number) {
  const totalW = width * TILE_SIZE
  const totalH = height * TILE_SIZE
  g.rect(0, 0, totalW, totalH)
  g.fill(0xf3f4f6)
  for (let x = 0; x <= width; x++) {
    g.moveTo(x * TILE_SIZE, 0)
    g.lineTo(x * TILE_SIZE, totalH)
  }
  for (let y = 0; y <= height; y++) {
    g.moveTo(0, y * TILE_SIZE)
    g.lineTo(totalW, y * TILE_SIZE)
  }
  g.stroke({ color: 0xe5e7eb, width: 0.5 })
}

function renderElements(layer: PIXI.Container, elements: MapElement[]) {
  layer.removeChildren()
  for (const el of elements) {
    const g = new PIXI.Graphics()
    const color = ELEMENT_COLORS[el.type] ?? 0x9ca3af
    g.rect(el.x * TILE_SIZE, el.y * TILE_SIZE, el.width * TILE_SIZE - 1, el.height * TILE_SIZE - 1)
    g.fill(color)
    layer.addChild(g)
  }
}

export function GameCanvas({ spaceId, spaceWidth, spaceHeight }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<PIXI.Application | null>(null)
  const worldRef = useRef<PIXI.Container | null>(null)
  const objectLayerRef = useRef<PIXI.Container | null>(null)
  const playerLayerRef = useRef<PIXI.Container | null>(null)
  const spritesRef = useRef<Map<string, PlayerSprite>>(new Map())
  const localSpriteRef = useRef<PIXI.Container | null>(null)

  // ── PixiJS init ────────────────────────────────────────────────────────────
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let destroyed = false
    const app = new PIXI.Application()

    ;(async () => {
      await app.init({
        resizeTo: el,
        backgroundColor: 0xe5e7eb,
        antialias: false,
      })

      if (destroyed) {
        app.destroy(true, { children: true })
        return
      }

      el.appendChild(app.canvas)
      appRef.current = app

      // World container (camera-controlled)
      const world = new PIXI.Container()
      app.stage.addChild(world)
      worldRef.current = world

      // Tile layer (static, drawn once)
      const tileG = new PIXI.Graphics()
      drawTileLayer(tileG, spaceWidth, spaceHeight)
      world.addChild(tileG)

      // Object layer (updated on room state)
      const objectLayer = new PIXI.Container()
      world.addChild(objectLayer)
      objectLayerRef.current = objectLayer

      // Player layer
      const playerLayer = new PIXI.Container()
      world.addChild(playerLayer)
      playerLayerRef.current = playerLayer

      // Ticker: lerp remote sprites + camera follow local player
      app.ticker.add(() => {
        if (!appRef.current) return   // guard against post-destroy tick
        for (const [, sprite] of spritesRef.current) {
          if (sprite === localSpriteRef.current) continue
          sprite.x += (sprite.targetX - sprite.x) * LERP_FACTOR
          sprite.y += (sprite.targetY - sprite.y) * LERP_FACTOR
        }

        const localSprite = localSpriteRef.current
        if (localSprite) {
          const { width: screenW, height: screenH } = app.renderer
          const targetX = screenW / 2 - localSprite.x - TILE_SIZE / 2
          const targetY = screenH / 2 - localSprite.y - TILE_SIZE / 2
          world.x += (targetX - world.x) * LERP_FACTOR
          world.y += (targetY - world.y) * LERP_FACTOR
        }
      })
    })()

    return () => {
      destroyed = true
      if (appRef.current) {
        appRef.current.ticker.stop()
        appRef.current.destroy(true, { children: true })
        appRef.current = null
        worldRef.current = null
        objectLayerRef.current = null
        playerLayerRef.current = null
        spritesRef.current.clear()
        localSpriteRef.current = null
      }
    }
  }, [spaceWidth, spaceHeight])

  // ── WS event callbacks ─────────────────────────────────────────────────────

  const onRoomState = useCallback((players: Player[], elements: MapElement[]) => {
    const objectLayer = objectLayerRef.current
    const playerLayer = playerLayerRef.current
    if (!objectLayer || !playerLayer) return

    renderElements(objectLayer, elements)

    // Rebuild player sprites
    for (const [, sprite] of spritesRef.current) {
      sprite.destroy({ children: true })
    }
    playerLayer.removeChildren()
    spritesRef.current.clear()
    localSpriteRef.current = null

    const localUserId = useGameStore.getState().localUserId

    for (const player of players) {
      const isLocal = player.userId === localUserId
      const sprite = makePlayerSprite(player, isLocal)
      playerLayer.addChild(sprite)
      spritesRef.current.set(player.userId, sprite)

      if (isLocal) {
        localSpriteRef.current = sprite
        // Snap camera immediately (no lerp on initial load)
        const app = appRef.current
        const world = worldRef.current
        if (app && world) {
          world.x = app.renderer.width / 2 - sprite.x - TILE_SIZE / 2
          world.y = app.renderer.height / 2 - sprite.y - TILE_SIZE / 2
        }
      }
    }
  }, [])

  const onPlayerJoined = useCallback((player: Player) => {
    const playerLayer = playerLayerRef.current
    if (!playerLayer || spritesRef.current.has(player.userId)) return
    const localUserId = useGameStore.getState().localUserId
    const isLocal = player.userId === localUserId
    const sprite = makePlayerSprite(player, isLocal)
    playerLayer.addChild(sprite)
    spritesRef.current.set(player.userId, sprite)
    if (isLocal) localSpriteRef.current = sprite
  }, [])

  const onPlayerMoved = useCallback((userId: string, x: number, y: number, _dir: Player['direction']) => {
    const sprite = spritesRef.current.get(userId)
    if (!sprite) return
    sprite.targetX = x * TILE_SIZE
    sprite.targetY = y * TILE_SIZE
  }, [])

  const onPlayerStopped = useCallback((_userId: string) => {
    // Lerp naturally settles; no action needed
  }, [])

  const onPlayerLeft = useCallback((userId: string) => {
    const sprite = spritesRef.current.get(userId)
    if (!sprite) return
    playerLayerRef.current?.removeChild(sprite)
    sprite.destroy({ children: true })
    spritesRef.current.delete(userId)
    if (localSpriteRef.current === sprite) localSpriteRef.current = null
  }, [])

  const callbacks: GameSocketCallbacks = {
    onRoomState,
    onPlayerJoined,
    onPlayerMoved,
    onPlayerStopped,
    onPlayerLeft,
  }

  useGameSocket(spaceId, callbacks)
  usePlayerMovement(localSpriteRef)

  return <div ref={containerRef} className="absolute inset-0" />
}
