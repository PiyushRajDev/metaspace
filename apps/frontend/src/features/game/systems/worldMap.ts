import { MapElement } from '@metaspace/shared'
import { LoadedWorldMap, SpaceDimensions, WorldMapJson } from '../types/runtime'

const PASSABLE_DEFAULTS: Record<string, boolean> = {
  wall: false,
  desk: false,
  window: false,
  floor: true,
  chair: true,
  plant: true,
  door: true,
}

export function isElementPassable(element: MapElement): boolean {
  if (element.metadata && 'passable' in element.metadata) {
    return Boolean(element.metadata.passable)
  }
  return PASSABLE_DEFAULTS[element.type] ?? true
}

export function buildWorldMapJson(
  dimensions: SpaceDimensions,
  elements: MapElement[],
): WorldMapJson {
  const floor = Array.from({ length: dimensions.height }, () =>
    Array.from({ length: dimensions.width }, () => 1),
  )

  return {
    width: dimensions.width,
    height: dimensions.height,
    tileSize: dimensions.tileSize,
    floor,
    elements,
  }
}

function buildCollisionGrid(map: WorldMapJson): boolean[][] {
  const collision = Array.from({ length: map.height }, () =>
    Array.from({ length: map.width }, () => false),
  )

  for (const element of map.elements) {
    if (isElementPassable(element)) continue
    for (let dy = 0; dy < element.height; dy++) {
      for (let dx = 0; dx < element.width; dx++) {
        const tx = element.x + dx
        const ty = element.y + dy
        if (tx < 0 || tx >= map.width || ty < 0 || ty >= map.height) continue
        collision[ty][tx] = true
      }
    }
  }

  return collision
}

export function loadWorldMapFromJson(input: string | WorldMapJson): LoadedWorldMap {
  const parsed = typeof input === 'string' ? (JSON.parse(input) as WorldMapJson) : input
  return {
    ...parsed,
    collision: buildCollisionGrid(parsed),
  }
}

export function splitWorldElements(elements: MapElement[]): {
  walls: MapElement[]
  objects: MapElement[]
} {
  const walls: MapElement[] = []
  const objects: MapElement[] = []

  for (const element of elements) {
    if (element.type === 'wall') {
      walls.push(element)
      continue
    }
    objects.push(element)
  }

  return { walls, objects }
}

