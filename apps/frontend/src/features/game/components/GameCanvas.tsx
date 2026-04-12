'use client'

import { useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import { MapElement } from '@metaspace/shared'
import { useAuthStore } from '@/features/auth/store/authStore'
import { GameEngine } from '../engine/GameEngine'
import { GameRealtimeClient } from '../network/GameRealtimeClient'
import { useGameStore } from '../store/gameStore'

interface Props {
  spaceId: string
  spaceWidth: number
  spaceHeight: number
  initialElements: MapElement[]
}

export function GameCanvas({ spaceId, spaceWidth, spaceHeight, initialElements }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  const realtimeRef = useRef<GameRealtimeClient | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const { token, user } = useAuthStore.getState()
    if (!container || !token || !user) return

    let active = true

    const bootstrap = async () => {
      const engine = await GameEngine.create({
        container,
        widthTiles: spaceWidth,
        heightTiles: spaceHeight,
        tileSize: 32,
        initialElements,
        onLocalMoveIntent: (x, y, direction) => {
          realtimeRef.current?.sendMovement(x, y, direction)
          useGameStore.getState().movePlayer(user.id, x, y, direction)
        },
        onBlockedMove: () => {
          useGameStore.getState().setStatusMessage('Blocked: cannot walk through this tile.')
        },
      })

      if (!active) {
        engine.destroy()
        return
      }

      engineRef.current = engine
      engine.setLocalUserId(user.id)
      useGameStore.getState().setLocalUser(user.id)

      const realtime = new GameRealtimeClient()
      realtimeRef.current = realtime

      realtime.connect({
        spaceId,
        token,
        onStatus: (state, attempt) => {
          useGameStore.getState().setConnectionState(state, attempt)
          if (state === 'disconnected') {
            useGameStore.getState().setStatusMessage(`Reconnecting… attempt ${attempt}`)
          }
          if (state === 'connected') {
            useGameStore.getState().setStatusMessage('Connected')
          }
        },
        onEvent: (event) => {
          const game = useGameStore.getState()
          if (!engineRef.current) return

          switch (event.type) {
            case 'ROOM_STATE': {
              game.setRoomState(event.players, event.elements)
              engineRef.current.setRoomState(event.players, event.elements)
              break
            }
            case 'USER_JOINED': {
              game.upsertPlayer(event.player)
              engineRef.current.addOrUpdatePlayer(event.player)
              if (event.player.userId !== user.id) {
                toast.success(`${event.player.username} joined`)
                game.setStatusMessage(`${event.player.username} joined the space`)
              }
              break
            }
            case 'MOVEMENT': {
              game.movePlayer(event.userId, event.x, event.y, event.direction)
              engineRef.current.applyMovement(event.userId, event.x, event.y, event.direction)
              break
            }
            case 'USER_STOPPED': {
              break
            }
            case 'USER_LEFT': {
              const leavingPlayer = game.players.find((player) => player.userId === event.userId)
              game.removePlayer(event.userId)
              engineRef.current.removePlayer(event.userId)
              if (leavingPlayer && leavingPlayer.userId !== user.id) {
                toast(`${leavingPlayer.username} left`)
                game.setStatusMessage(`${leavingPlayer.username} left the space`)
              }
              break
            }
            case 'ERROR': {
              game.setStatusMessage(event.message)
              toast.error(event.message)
              break
            }
          }
        },
      })
    }

    bootstrap()

    return () => {
      active = false
      realtimeRef.current?.disconnect()
      realtimeRef.current = null
      engineRef.current?.destroy()
      engineRef.current = null
      useGameStore.getState().reset()
    }
  }, [spaceId, spaceWidth, spaceHeight, initialElements])

  return <div ref={containerRef} className="absolute inset-0" />
}
