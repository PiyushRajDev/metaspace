import { MapElement, Player } from '@metaspace/shared'

export type Direction = Player['direction']

export interface SpaceDimensions {
  width: number
  height: number
  tileSize: number
}

export interface WorldMapJson {
  width: number
  height: number
  tileSize: number
  floor: number[][]
  elements: MapElement[]
}

export interface LoadedWorldMap extends WorldMapJson {
  collision: boolean[][]
}

export interface CanonicalRoomStateEvent {
  type: 'ROOM_STATE'
  players: Player[]
  elements: MapElement[]
}

export interface CanonicalMovementEvent {
  type: 'MOVEMENT'
  userId: string
  x: number
  y: number
  direction: Direction
}

export interface CanonicalJoinedEvent {
  type: 'USER_JOINED'
  player: Player
}

export interface CanonicalStoppedEvent {
  type: 'USER_STOPPED'
  userId: string
}

export interface CanonicalLeftEvent {
  type: 'USER_LEFT'
  userId: string
}

export interface CanonicalErrorEvent {
  type: 'ERROR'
  code: string
  message: string
}

export type CanonicalServerEvent =
  | CanonicalRoomStateEvent
  | CanonicalMovementEvent
  | CanonicalJoinedEvent
  | CanonicalStoppedEvent
  | CanonicalLeftEvent
  | CanonicalErrorEvent

