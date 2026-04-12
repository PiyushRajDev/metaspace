# Phase 2: Space Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the placeholder `/builder/[id]` page with a fully functional tile-based map editor — palette + PixiJS canvas + toolbar — that lets users place/delete elements, pan/zoom, undo/redo, and save to the existing REST API.

**Architecture:** Zustand (`builderStore`) is the single source of truth for selected element type, placed elements, and undo/redo history. `BuilderCanvas` mirrors that state into PixiJS directly (no React re-renders for canvas updates). Ghost preview and pan live only inside PixiJS event handlers, updated via `useBuilderStore.getState()` to avoid stale closures. React Query handles the initial data fetch (spaces list + elements) and the save mutation.

**Tech Stack:** PixiJS v8.1.0, Zustand v4, TanStack Query v5, react-hot-toast, Next.js 14 App Router, Tailwind CSS, TypeScript, `@metaspace/shared` (BUILDER_TILE_SIZE=16, ELEMENT_TYPES, MapElement, MapElementInput)

---

## Existing infrastructure (no changes needed)

| Already built | Used by builder |
|---|---|
| `PUT /api/spaces/:id/elements` | save map |
| `GET /api/spaces/:id/elements` | load elements |
| `GET /api/spaces` | load space metadata (name, width, height) |
| `apiClient` with JWT interceptor | all API calls |
| `useSpaces()` / `spacesQueries.list()` | find space by id |
| `MapElement`, `MapElementInput`, `BUILDER_TILE_SIZE`, `ELEMENT_TYPES` | typing + constants |

---

## File Map

**Create:**
- `apps/frontend/src/features/builder/store/builderStore.ts` — Zustand: selectedType, placedElements, zoom, panX, panY, history stack + all actions
- `apps/frontend/src/features/builder/hooks/useSaveElements.ts` — React Query mutation wrapping `PUT /api/spaces/:id/elements`
- `apps/frontend/src/features/builder/hooks/useBuilderState.ts` — orchestrates space + elements load, exposes save handler
- `apps/frontend/src/features/builder/components/ElementPalette.tsx` — 72px left panel: category groups, element buttons, selection highlight
- `apps/frontend/src/features/builder/components/BuilderToolbar.tsx` — top bar: space name, undo/redo buttons, zoom %, Save button
- `apps/frontend/src/features/builder/components/BuilderCanvas.tsx` — PixiJS canvas: grid, element layer, ghost preview, pointer/wheel/right-click events

**Modify:**
- `apps/frontend/src/features/spaces/queries/spaces.queries.ts` — add `elements(id)` query factory
- `apps/frontend/src/app/(app)/builder/[id]/page.tsx` — replace placeholder with 3-panel builder layout

---

## Task 1: Add `elements` query factory to spacesQueries

**Files:**
- Modify: `apps/frontend/src/features/spaces/queries/spaces.queries.ts`

- [ ] **Step 1: Update the query file**

Replace the full contents of `apps/frontend/src/features/spaces/queries/spaces.queries.ts`:

```ts
import { apiClient } from '@/lib/api/client'
import { MapElement, Space } from '@metaspace/shared'

export const spacesQueries = {
  list: () => ({
    queryKey: ['spaces'],
    queryFn: () => apiClient.get<Space[]>('/spaces').then(r => r.data),
  }),
  elements: (spaceId: string) => ({
    queryKey: ['spaces', spaceId, 'elements'],
    queryFn: () =>
      apiClient.get<MapElement[]>(`/spaces/${spaceId}/elements`).then(r => r.data),
    enabled: !!spaceId,
  }),
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/features/spaces/queries/spaces.queries.ts
git commit -m "feat(builder): add elements query factory to spacesQueries"
```

---

## Task 2: Builder Zustand store

**Files:**
- Create: `apps/frontend/src/features/builder/store/builderStore.ts`

- [ ] **Step 1: Create the store**

```ts
import { create } from 'zustand'
import { ElementType, MapElement } from '@metaspace/shared'

interface BuilderState {
  // selection
  selectedType: ElementType | null
  // canvas data
  placedElements: MapElement[]
  // viewport
  zoom: number
  panX: number
  panY: number
  // undo/redo — each entry is a full snapshot of placedElements
  history: MapElement[][]
  historyIndex: number

  // actions
  selectType: (type: ElementType | null) => void
  loadElements: (elements: MapElement[]) => void
  placeElement: (element: MapElement) => void
  deleteElement: (id: string) => void
  setZoom: (zoom: number) => void
  setPan: (x: number, y: number) => void
  undo: () => void
  redo: () => void
  reset: () => void
}

const INITIAL_STATE = {
  selectedType: null,
  placedElements: [],
  zoom: 1,
  panX: 20,
  panY: 20,
  history: [[]] as MapElement[][],
  historyIndex: 0,
}

function pushHistory(history: MapElement[][], index: number, snapshot: MapElement[]) {
  // Truncate any redo future, append snapshot, cap at 50 entries
  const next = [...history.slice(0, index + 1), snapshot].slice(-50)
  return { history: next, historyIndex: next.length - 1 }
}

export const useBuilderStore = create<BuilderState>()((set, get) => ({
  ...INITIAL_STATE,

  selectType: (type) => set({ selectedType: type }),

  loadElements: (elements) =>
    set({ placedElements: elements, history: [elements], historyIndex: 0 }),

  placeElement: (element) =>
    set((state) => {
      // Overwrite any existing element at the same tile (no stacking)
      const filtered = state.placedElements.filter(
        (el) => !(el.x === element.x && el.y === element.y),
      )
      const newElements = [...filtered, element]
      return { placedElements: newElements, ...pushHistory(state.history, state.historyIndex, newElements) }
    }),

  deleteElement: (id) =>
    set((state) => {
      const newElements = state.placedElements.filter((el) => el.id !== id)
      return { placedElements: newElements, ...pushHistory(state.history, state.historyIndex, newElements) }
    }),

  setZoom: (zoom) => set({ zoom }),

  setPan: (x, y) => set({ panX: x, panY: y }),

  undo: () =>
    set((state) => {
      if (state.historyIndex <= 0) return state
      const newIndex = state.historyIndex - 1
      return { historyIndex: newIndex, placedElements: state.history[newIndex] }
    }),

  redo: () =>
    set((state) => {
      if (state.historyIndex >= state.history.length - 1) return state
      const newIndex = state.historyIndex + 1
      return { historyIndex: newIndex, placedElements: state.history[newIndex] }
    }),

  reset: () => set(INITIAL_STATE),
}))
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/features/builder/store/builderStore.ts
git commit -m "feat(builder): add Zustand builder store with undo/redo history"
```

---

## Task 3: useSaveElements mutation hook

**Files:**
- Create: `apps/frontend/src/features/builder/hooks/useSaveElements.ts`

- [ ] **Step 1: Create the hook**

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { apiClient } from '@/lib/api/client'
import { MapElement, MapElementInput } from '@metaspace/shared'
import { useBuilderStore } from '../store/builderStore'

export function useSaveElements(spaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (elements: MapElementInput[]) =>
      apiClient
        .put<MapElement[]>(`/spaces/${spaceId}/elements`, { elements })
        .then((r) => r.data),

    onSuccess: (savedElements) => {
      // Update React Query cache so a subsequent refetch won't overwrite
      queryClient.setQueryData(['spaces', spaceId, 'elements'], savedElements)
      // Replace temp IDs with server-assigned IDs
      useBuilderStore.getState().loadElements(savedElements)
      toast.success('Map saved')
    },

    onError: () => {
      toast.error('Failed to save map')
    },
  })
}
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/features/builder/hooks/useSaveElements.ts
git commit -m "feat(builder): add useSaveElements mutation hook"
```

---

## Task 4: useBuilderState orchestration hook

**Files:**
- Create: `apps/frontend/src/features/builder/hooks/useBuilderState.ts`

**What it does:**
1. Finds the space in the cached list (by id) for name/width/height
2. Fetches existing map elements via `GET /api/spaces/:id/elements`
3. Loads elements into the builder store exactly once (ignores future refetches to preserve unsaved edits)
4. Exposes a `save()` function that strips IDs/spaceId → calls the mutation

- [ ] **Step 1: Create the hook**

```ts
import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MapElementInput } from '@metaspace/shared'
import { spacesQueries } from '@/features/spaces/queries/spaces.queries'
import { useSpaces } from '@/features/spaces/hooks/useSpaces'
import { useBuilderStore } from '../store/builderStore'
import { useSaveElements } from './useSaveElements'

export function useBuilderState(spaceId: string) {
  const { data: spaces, isLoading: spacesLoading } = useSpaces()
  const { data: elements, isSuccess: elementsLoaded } = useQuery(
    spacesQueries.elements(spaceId),
  )

  const space = spaces?.find((s) => s.id === spaceId)
  const { loadElements, reset } = useBuilderStore()
  const saveElementsMutation = useSaveElements(spaceId)

  // Reset store when mounting/switching spaces, then load once on first success
  useEffect(() => {
    reset()
  }, [spaceId]) // eslint-disable-line react-hooks/exhaustive-deps

  const hasLoaded = useRef(false)
  useEffect(() => {
    if (elementsLoaded && elements && !hasLoaded.current) {
      hasLoaded.current = true
      loadElements(elements)
    }
  }, [elementsLoaded]) // intentionally exclude elements — load once, never overwrite unsaved edits
  // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const { placedElements } = useBuilderStore.getState()
    const inputs: MapElementInput[] = placedElements.map(
      ({ type, x, y, width, height, metadata }) => ({
        type,
        x,
        y,
        width,
        height,
        ...(metadata !== undefined && { metadata }),
      }),
    )
    saveElementsMutation.mutate(inputs)
  }

  return {
    space,
    isLoading: spacesLoading || !elementsLoaded,
    isError: !spacesLoading && spaces !== undefined && !space,
    isSaving: saveElementsMutation.isPending,
    save,
  }
}
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/features/builder/hooks/useBuilderState.ts
git commit -m "feat(builder): add useBuilderState hook for load/save orchestration"
```

---

## Task 5: ElementPalette component

**Files:**
- Create: `apps/frontend/src/features/builder/components/ElementPalette.tsx`

The palette is a 72px-wide left panel. Elements are grouped into 5 categories. Clicking a button selects that type (highlights it). Clicking the selected type deselects it.

- [ ] **Step 1: Create the component**

```tsx
'use client'
import { ElementType } from '@metaspace/shared'
import { useBuilderStore } from '../store/builderStore'

const CATEGORIES = [
  {
    label: 'Walls',
    items: [{ type: 'wall' as ElementType, emoji: '🧱', title: 'Wall' }],
  },
  {
    label: 'Floors',
    items: [{ type: 'floor' as ElementType, emoji: '⬜', title: 'Floor' }],
  },
  {
    label: 'Furniture',
    items: [
      { type: 'desk' as ElementType, emoji: '🖥️', title: 'Desk' },
      { type: 'chair' as ElementType, emoji: '🪑', title: 'Chair' },
    ],
  },
  {
    label: 'Nature',
    items: [{ type: 'plant' as ElementType, emoji: '🌿', title: 'Plant' }],
  },
  {
    label: 'Doors',
    items: [
      { type: 'door' as ElementType, emoji: '🚪', title: 'Door' },
      { type: 'window' as ElementType, emoji: '🪟', title: 'Window' },
    ],
  },
]

export function ElementPalette() {
  const { selectedType, selectType } = useBuilderStore()

  return (
    <aside className="flex w-[72px] flex-col gap-4 border-r border-gray-200 bg-white py-4 overflow-y-auto shrink-0">
      {CATEGORIES.map((cat) => (
        <div key={cat.label} className="flex flex-col items-center gap-1">
          <span className="text-[9px] font-medium uppercase tracking-wide text-gray-400 px-1 text-center leading-tight">
            {cat.label}
          </span>
          {cat.items.map(({ type, emoji, title }) => {
            const isSelected = selectedType === type
            return (
              <button
                key={type}
                title={title}
                onClick={() => selectType(isSelected ? null : type)}
                className={[
                  'flex h-11 w-11 flex-col items-center justify-center rounded-lg text-xl transition-colors',
                  isSelected
                    ? 'bg-violet-100 ring-2 ring-violet-500'
                    : 'hover:bg-gray-100 text-gray-600',
                ].join(' ')}
              >
                {emoji}
              </button>
            )
          })}
        </div>
      ))}
    </aside>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/features/builder/components/ElementPalette.tsx
git commit -m "feat(builder): add ElementPalette component with 5 categories"
```

---

## Task 6: BuilderToolbar component

**Files:**
- Create: `apps/frontend/src/features/builder/components/BuilderToolbar.tsx`

Reads undo/redo availability and current zoom from the store. Calls `onSave` when Save is clicked. Does not handle keyboard shortcuts (those live in the page).

- [ ] **Step 1: Create the component**

```tsx
'use client'
import { useBuilderStore } from '../store/builderStore'

interface BuilderToolbarProps {
  spaceName: string
  isSaving: boolean
  onSave: () => void
}

export function BuilderToolbar({ spaceName, isSaving, onSave }: BuilderToolbarProps) {
  const { historyIndex, history, zoom, undo, redo } = useBuilderStore()
  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4">
      <a
        href="/dashboard"
        className="mr-2 flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
        title="Back to dashboard"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </a>

      <span className="max-w-[180px] truncate font-semibold text-gray-900">{spaceName}</span>

      <div className="flex-1" />

      {/* Undo / Redo */}
      <button
        onClick={undo}
        disabled={!canUndo}
        title="Undo (Ctrl+Z)"
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 010 16H3" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10l4-4M3 10l4 4" />
        </svg>
      </button>
      <button
        onClick={redo}
        disabled={!canRedo}
        title="Redo (Ctrl+Y)"
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10H11a8 8 0 000 16h10" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10l-4-4M21 10l-4 4" />
        </svg>
      </button>

      {/* Zoom */}
      <span className="w-12 text-center text-sm tabular-nums text-gray-500">
        {Math.round(zoom * 100)}%
      </span>

      {/* Save */}
      <button
        onClick={onSave}
        disabled={isSaving}
        className="rounded-lg bg-violet-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        {isSaving ? 'Saving…' : 'Save'}
      </button>
    </header>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/features/builder/components/BuilderToolbar.tsx
git commit -m "feat(builder): add BuilderToolbar with undo/redo/zoom/save controls"
```

---

## Task 7: BuilderCanvas (PixiJS)

**Files:**
- Create: `apps/frontend/src/features/builder/components/BuilderCanvas.tsx`

**PixiJS v8 key APIs used:**
- `new Application()` → `await app.init({ resizeTo, backgroundColor, antialias })`
- `app.canvas` — the HTMLCanvasElement, append to container div
- `new Graphics()` → `.rect(x, y, w, h).fill(color)` / `.moveTo().lineTo().stroke({ color, width })`
- `new Container()` — for grouping/transforming layers
- `stage.eventMode = 'static'`, `stage.hitArea = app.screen` — enable pointer events
- `stage.on('pointermove' | 'pointerdown' | 'pointerup', handler)` — PixiJS pointer events
- DOM `canvas.addEventListener('contextmenu' | 'wheel')` — for right-click and scroll

**Canvas layers inside the viewport container (handles pan/zoom via `viewport.x/y/scale`):**
1. `gridGraphics` — drawn once (static grid + border)
2. `elementsLayer` (Container) — cleared + redrawn whenever `placedElements` changes
3. `ghostGraphics` — updated on every pointermove (no React, no store, pure PixiJS)

**Color map:**
```
wall   → 0x334155  (slate-700)
floor  → 0xcbd5e1  (slate-300)
desk   → 0x92400e  (amber-800)
chair  → 0x7c3aed  (violet-600)
plant  → 0x16a34a  (green-600)
door   → 0xb45309  (amber-700)
window → 0x38bdf8  (sky-400)
```

**Interactions:**
- Left-click: snap cursor to grid → call `placeElement` (overrides same tile)
- Right-click (contextmenu): find element at tile → call `deleteElement`
- Pointer move: update ghost graphic (no store write)
- Scroll wheel: zoom toward cursor (min 0.5×, max 4×), update store zoom + pan
- Middle-mouse drag: pan the viewport, update store panX/panY
- All store reads inside event handlers use `useBuilderStore.getState()` (avoids stale closures)

- [ ] **Step 1: Create the complete component**

```tsx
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
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors (PixiJS types are bundled with pixi.js v8).

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/features/builder/components/BuilderCanvas.tsx
git commit -m "feat(builder): add BuilderCanvas with PixiJS grid, place/delete, pan, zoom"
```

---

## Task 8: Replace builder page placeholder + keyboard shortcuts

**Files:**
- Modify: `apps/frontend/src/app/(app)/builder/[id]/page.tsx`

The `(app)/layout.tsx` renders `<main className="flex-1 overflow-auto">`. The builder must use `h-full` to fill it and `overflow-hidden` on inner containers (the canvas must not cause scroll). The sidebar is 56px (w-14); `main` gets the rest.

- [ ] **Step 1: Replace the placeholder page**

```tsx
'use client'
import { useEffect } from 'react'
import { useBuilderStore } from '@/features/builder/store/builderStore'
import { useBuilderState } from '@/features/builder/hooks/useBuilderState'
import { BuilderToolbar } from '@/features/builder/components/BuilderToolbar'
import { ElementPalette } from '@/features/builder/components/ElementPalette'
import { BuilderCanvas } from '@/features/builder/components/BuilderCanvas'

export default function BuilderPage({ params }: { params: { id: string } }) {
  const spaceId = params.id
  const { space, isLoading, isError, isSaving, save } = useBuilderState(spaceId)
  const { undo, redo } = useBuilderStore()

  // Global keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      const ctrl = e.ctrlKey || e.metaKey
      if (!ctrl) return
      if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
      if (e.key === 'y')                 { e.preventDefault(); redo() }
      if (e.key === 'z' && e.shiftKey)   { e.preventDefault(); redo() }
      if (e.key === 's')                 { e.preventDefault(); save() }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [undo, redo, save])

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center text-gray-400">
        Loading space…
      </div>
    )
  }

  if (isError || !space) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-gray-500">
        <p className="font-medium">Space not found.</p>
        <a href="/dashboard" className="text-sm text-violet-600 hover:underline">
          Back to dashboard
        </a>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <BuilderToolbar spaceName={space.name} isSaving={isSaving} onSave={save} />
      <div className="flex flex-1 overflow-hidden">
        <ElementPalette />
        <BuilderCanvas
          spaceId={space.id}
          spaceWidth={space.width}
          spaceHeight={space.height}
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify TypeScript + full build**

```bash
cd apps/frontend && npx tsc --noEmit && npx next build 2>&1 | tail -20
```

Expected: clean build, no type errors.

- [ ] **Step 3: Run dev server and manually verify**

```bash
cd /path/to/metaspace && npm run dev
```

Open `http://localhost:3000` → log in → create or open a space → click "Edit" on a SpaceCard → `http://localhost:3000/builder/<space-id>`.

Checklist:
- [ ] Toolbar shows space name, Undo/Redo disabled initially, Save button, zoom = 100%
- [ ] Left palette shows 5 categories with emoji buttons
- [ ] Canvas renders a grid (40×30 tiles at 16px = 640×480 grid)
- [ ] Clicking a palette button highlights it; clicking canvas places a colored tile
- [ ] Right-clicking a tile removes it
- [ ] Scroll wheel zooms in/out, zoom % updates in toolbar
- [ ] Middle-mouse drag pans the canvas
- [ ] Ctrl+Z undoes last placement; Ctrl+Y redoes it; Undo button disables when at start
- [ ] Clicking Save shows "Map saved" toast; reloading the builder restores saved tiles
- [ ] Clicking another palette element while one is selected switches selection; clicking same deselects (cursor goes blank)
- [ ] Navigating away and back resets the canvas to saved state (store resets on mount)

- [ ] **Step 4: Commit**

```bash
git add apps/frontend/src/app/(app)/builder/[id]/page.tsx
git commit -m "feat(builder): replace placeholder with full builder UI (Phase 2 complete)"
```

---

## Self-Review

### Spec coverage check

| Spec requirement | Task |
|---|---|
| Builder page scaffold (layout, palette, toolbar) | Tasks 5, 6, 8 |
| PixiJS builder canvas (grid, place/delete, snap-to-grid) | Task 7 |
| Save/load map elements via REST | Tasks 1, 3, 4 |
| Zoom + pan | Task 7 (wheel zoom, middle-mouse pan) |
| Undo/redo | Task 2 (store), Task 6 (toolbar buttons), Task 8 (keyboard) |
| Ghost preview follows cursor | Task 7 (pointermove handler) |
| Selected element highlighted in palette | Task 5 |
| Right-click to delete | Task 7 (contextmenu handler) |
| `PUT /api/spaces/:id/elements` save | Task 3 |
| Toast on save/error | Task 3 |

All spec requirements covered. No gaps found.

### Placeholder scan

No TBDs, no "implement later", no "similar to Task N" — every step contains complete code.

### Type consistency

- `ElementType` sourced from `@metaspace/shared` throughout — palette, store, canvas all use the same type
- `MapElement` (with id + spaceId) used in store; `MapElementInput` (without) used in save mutation — correct
- `spacesQueries.elements(id)` returns `MapElement[]` — matches what `loadElements` expects
- `useBuilderStore.getState()` used in all PixiJS handlers (avoids closure staleness)
- `placeElement` in store filters same-tile duplicates before inserting — no stacking issues
- `reset()` called in `useBuilderState` on mount — store is always clean when entering a new space
