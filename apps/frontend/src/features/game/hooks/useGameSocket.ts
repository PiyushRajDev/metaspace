import { useEffect, useRef } from 'react'
import { Player, MapElement } from '@metaspace/shared'
import { gameSocket } from '@/lib/ws/gameSocket'
import { useGameStore } from '../store/gameStore'
import { useAuthStore } from '@/features/auth/store/authStore'

export interface GameSocketCallbacks {
  onRoomState: (players: Player[], elements: MapElement[]) => void
  onPlayerJoined: (player: Player) => void
  onPlayerMoved: (userId: string, x: number, y: number, direction: Player['direction']) => void
  onPlayerStopped: (userId: string) => void
  onPlayerLeft: (userId: string) => void
}

export function useGameSocket(spaceId: string, callbacks: GameSocketCallbacks): void {
  const callbacksRef = useRef(callbacks)
  callbacksRef.current = callbacks

  useEffect(() => {
    const { token, user } = useAuthStore.getState()
    if (!token || !user) return

    useGameStore.getState().setLocalUser(user.id)

    gameSocket.onStatusChange = (state, attempt) =>
      useGameStore.getState().setConnectionState(state, attempt)

    const offRoomState = gameSocket.on('ROOM_STATE', (msg) => {
      useGameStore.getState().setRoomState(msg.players, msg.elements)
      callbacksRef.current.onRoomState(msg.players, msg.elements)
    })

    const offPlayerJoined = gameSocket.on('PLAYER_JOINED', (msg) => {
      useGameStore.getState().upsertPlayer(msg.player)
      callbacksRef.current.onPlayerJoined(msg.player)
    })

    const offPlayerMoved = gameSocket.on('PLAYER_MOVED', (msg) => {
      useGameStore.getState().movePlayer(msg.userId, msg.x, msg.y, msg.direction)
      callbacksRef.current.onPlayerMoved(msg.userId, msg.x, msg.y, msg.direction)
    })

    const offPlayerStopped = gameSocket.on('PLAYER_STOPPED', (msg) => {
      callbacksRef.current.onPlayerStopped(msg.userId)
    })

    const offPlayerLeft = gameSocket.on('PLAYER_LEFT', (msg) => {
      useGameStore.getState().removePlayer(msg.userId)
      callbacksRef.current.onPlayerLeft(msg.userId)
    })

    gameSocket.connect(spaceId, token)

    return () => {
      offRoomState()
      offPlayerJoined()
      offPlayerMoved()
      offPlayerStopped()
      offPlayerLeft()
      gameSocket.onStatusChange = undefined
      gameSocket.disconnect()
      useGameStore.getState().reset()
    }
  }, [spaceId])
}
