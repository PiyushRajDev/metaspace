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
