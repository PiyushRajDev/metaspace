import { WebSocket } from 'ws'
import { MapElement, Player } from '@metaspace/shared'

interface ConnectedPlayer {
  player: Player
  ws: WebSocket
}

interface Room {
  spaceId: string
  width: number
  height: number
  elements: MapElement[]
  players: Map<string, ConnectedPlayer>
}

class RoomManager {
  private rooms: Map<string, Room> = new Map()

  getOrCreateRoom(spaceId: string, width: number, height: number, elements: MapElement[]): Room {
    if (!this.rooms.has(spaceId)) {
      this.rooms.set(spaceId, { spaceId, width, height, elements, players: new Map() })
    }
    return this.rooms.get(spaceId)!
  }

  /** Returns the user's previous connection to this room, if there was one. */
  addPlayer(spaceId: string, player: Player, ws: WebSocket): WebSocket | undefined {
    const room = this.rooms.get(spaceId)
    if (!room) return undefined
    const previous = room.players.get(player.userId)?.ws
    room.players.set(player.userId, { player, ws })
    return previous
  }

  /**
   * Removes the player only if `ws` is still their current connection. When a
   * second tab takes over, the first one closing must not remove them.
   */
  removePlayer(spaceId: string, userId: string, ws: WebSocket): boolean {
    if (!this.isCurrent(spaceId, userId, ws)) return false
    const room = this.rooms.get(spaceId)!
    room.players.delete(userId)
    if (room.players.size === 0) this.rooms.delete(spaceId)
    return true
  }

  isCurrent(spaceId: string, userId: string, ws: WebSocket): boolean {
    return this.rooms.get(spaceId)?.players.get(userId)?.ws === ws
  }

  getPlayer(spaceId: string, userId: string): Player | undefined {
    return this.rooms.get(spaceId)?.players.get(userId)?.player
  }

  movePlayer(spaceId: string, userId: string, x: number, y: number, direction: Player['direction']): void {
    const room = this.rooms.get(spaceId)
    const entry = room?.players.get(userId)
    if (!entry) return
    entry.player.x = x
    entry.player.y = y
    entry.player.direction = direction
  }

  broadcast(spaceId: string, message: object, excludeUserId?: string): void {
    const room = this.rooms.get(spaceId)
    if (!room) return
    const data = JSON.stringify(message)
    for (const [uid, { ws }] of room.players) {
      if (uid === excludeUserId) continue
      if (ws.readyState === WebSocket.OPEN) ws.send(data)
    }
  }

  getPlayers(spaceId: string): Player[] {
    const room = this.rooms.get(spaceId)
    if (!room) return []
    return Array.from(room.players.values()).map(({ player }) => player)
  }

  getRoom(spaceId: string): Room | undefined {
    return this.rooms.get(spaceId)
  }
}

export const roomManager = new RoomManager()
