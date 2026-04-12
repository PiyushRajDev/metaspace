import { Player } from '@metaspace/shared'
import { gameSocket, ConnectionState } from '@/lib/ws/gameSocket'
import { CanonicalServerEvent, Direction } from '../types/runtime'
import { adaptServerEvent } from './protocolAdapter'

interface ConnectParams {
  spaceId: string
  token: string
  onStatus: (state: ConnectionState, reconnectAttempt: number) => void
  onEvent: (event: CanonicalServerEvent) => void
}

type Unsubscribe = () => void

export class GameRealtimeClient {
  private unsubscribers: Unsubscribe[] = []
  private connected = false

  connect(params: ConnectParams): void {
    this.disconnect()

    gameSocket.onStatusChange = params.onStatus

    this.unsubscribers.push(
      gameSocket.on('ROOM_STATE', (message) => params.onEvent(adaptServerEvent(message))),
      gameSocket.on('PLAYER_JOINED', (message) => params.onEvent(adaptServerEvent(message))),
      gameSocket.on('PLAYER_MOVED', (message) => params.onEvent(adaptServerEvent(message))),
      gameSocket.on('PLAYER_STOPPED', (message) => params.onEvent(adaptServerEvent(message))),
      gameSocket.on('PLAYER_LEFT', (message) => params.onEvent(adaptServerEvent(message))),
      gameSocket.on('ERROR', (message) => params.onEvent(adaptServerEvent(message))),
    )

    this.connected = true
    gameSocket.connect(params.spaceId, params.token)
  }

  sendMovement(x: number, y: number, direction: Direction): void {
    gameSocket.sendMove(x, y, direction)
  }

  sendStop(): void {
    gameSocket.sendStop()
  }

  sendLeave(): void {
    gameSocket.sendLeave()
  }

  disconnect(): void {
    if (!this.connected) return
    this.connected = false
    for (const unsubscribe of this.unsubscribers) {
      unsubscribe()
    }
    this.unsubscribers = []
    gameSocket.onStatusChange = undefined
    gameSocket.disconnect()
  }
}

export function formatPresenceText(player: Player, action: 'joined' | 'left'): string {
  return `${player.username} ${action}`
}

