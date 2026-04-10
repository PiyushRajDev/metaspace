export const TILE_SIZE = 32 // pixels per tile in game view
export const BUILDER_TILE_SIZE = 16 // pixels per tile in builder
export const MAX_SPACE_WIDTH = 80 // tiles
export const MAX_SPACE_HEIGHT = 60 // tiles
export const DEFAULT_SPACE_WIDTH = 40
export const DEFAULT_SPACE_HEIGHT = 30
export const WS_RECONNECT_MAX_ATTEMPTS = 5
export const LERP_FACTOR = 0.2

export const ELEMENT_TYPES = [
  'wall',
  'floor',
  'desk',
  'chair',
  'plant',
  'door',
  'window',
] as const

export type ElementType = typeof ELEMENT_TYPES[number]
