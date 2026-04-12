import { ServerMessage } from '@metaspace/shared'
import { CanonicalServerEvent } from '../types/runtime'

export function adaptServerEvent(message: ServerMessage): CanonicalServerEvent {
  switch (message.type) {
    case 'ROOM_STATE':
      return {
        type: 'ROOM_STATE',
        players: message.players,
        elements: message.elements,
      }
    case 'PLAYER_JOINED':
      return {
        type: 'USER_JOINED',
        player: message.player,
      }
    case 'PLAYER_MOVED':
      return {
        type: 'MOVEMENT',
        userId: message.userId,
        x: message.x,
        y: message.y,
        direction: message.direction,
      }
    case 'PLAYER_STOPPED':
      return {
        type: 'USER_STOPPED',
        userId: message.userId,
      }
    case 'PLAYER_LEFT':
      return {
        type: 'USER_LEFT',
        userId: message.userId,
      }
    case 'ERROR':
      return {
        type: 'ERROR',
        code: message.code,
        message: message.message,
      }
  }
}

