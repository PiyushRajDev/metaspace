import { LoadedWorldMap } from '../types/runtime'

export function isBlockedTile(map: LoadedWorldMap, x: number, y: number): boolean {
  if (x < 0 || x >= map.width || y < 0 || y >= map.height) return true
  return map.collision[y]?.[x] ?? true
}

