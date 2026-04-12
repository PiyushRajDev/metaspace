import { create } from 'zustand'
import { MapElement, Player } from '@metaspace/shared'
import type { ConnectionState } from '@/lib/ws/gameSocket'

interface SpaceInfo {
  id: string
  name: string
  width: number
  height: number
}

interface GameState {
  connectionState: ConnectionState
  reconnectAttempt: number
  players: Player[]
  localUserId: string | null
  space: SpaceInfo | null
  elements: MapElement[]

  setConnectionState: (state: ConnectionState, attempt: number) => void
  setLocalUser: (userId: string) => void
  setSpace: (space: SpaceInfo) => void
  setRoomState: (players: Player[], elements: MapElement[]) => void
  upsertPlayer: (player: Player) => void
  movePlayer: (userId: string, x: number, y: number, direction: Player['direction']) => void
  removePlayer: (userId: string) => void
  reset: () => void
}

export const useGameStore = create<GameState>()((set) => ({
  connectionState: 'idle',
  reconnectAttempt: 0,
  players: [],
  localUserId: null,
  space: null,
  elements: [],

  setConnectionState: (state, attempt) =>
    set({ connectionState: state, reconnectAttempt: attempt }),

  setLocalUser: (userId) => set({ localUserId: userId }),

  setSpace: (space) => set({ space }),

  setRoomState: (players, elements) => set({ players, elements }),

  upsertPlayer: (player) =>
    set((s) => ({
      players: [...s.players.filter(p => p.userId !== player.userId), player],
    })),

  movePlayer: (userId, x, y, direction) =>
    set((s) => ({
      players: s.players.map(p => p.userId === userId ? { ...p, x, y, direction } : p),
    })),

  removePlayer: (userId) =>
    set((s) => ({ players: s.players.filter(p => p.userId !== userId) })),

  reset: () =>
    set({
      connectionState: 'idle',
      reconnectAttempt: 0,
      players: [],
      localUserId: null,
      space: null,
      elements: [],
    }),
}))
