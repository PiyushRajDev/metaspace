import { useEffect } from 'react'
import type { Container } from 'pixi.js'
import { MapElement, Player, TILE_SIZE } from '@metaspace/shared'
import { gameSocket } from '@/lib/ws/gameSocket'
import { useGameStore } from '../store/gameStore'

const KEY_TO_DIRECTION: Record<string, Player['direction']> = {
  ArrowUp: 'up',   w: 'up',   W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
}

const DIRECTION_DELTA: Record<Player['direction'], { dx: number; dy: number }> = {
  up:    { dx: 0,  dy: -1 },
  down:  { dx: 0,  dy:  1 },
  left:  { dx: -1, dy:  0 },
  right: { dx:  1, dy:  0 },
}

const PASSABLE_DEFAULTS: Record<string, boolean> = {
  wall: false, desk: false, window: false,
  floor: true, chair: true, plant: true, door: true,
}

function isPassable(el: MapElement): boolean {
  const meta = el.metadata
  if (meta && 'passable' in meta) return Boolean(meta.passable)
  return PASSABLE_DEFAULTS[el.type] ?? true
}

export function usePlayerMovement(localSpriteRef: { current: Container | null }): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      const direction = KEY_TO_DIRECTION[e.key]
      if (!direction) return

      const { localUserId, players, elements, space } = useGameStore.getState()
      if (!localUserId || !space) return

      const local = players.find(p => p.userId === localUserId)
      if (!local) return

      const { dx, dy } = DIRECTION_DELTA[direction]
      const nx = local.x + dx
      const ny = local.y + dy

      if (nx < 0 || nx >= space.width || ny < 0 || ny >= space.height) return

      const blocked = elements.some(
        el => !isPassable(el) &&
          nx >= el.x && nx < el.x + el.width &&
          ny >= el.y && ny < el.y + el.height,
      )
      if (blocked) return

      // Optimistic visual update
      const sprite = localSpriteRef.current
      if (sprite) {
        sprite.x = nx * TILE_SIZE
        sprite.y = ny * TILE_SIZE
      }

      // Update store for MiniMap
      useGameStore.getState().movePlayer(localUserId, nx, ny, direction)

      // Send to server
      gameSocket.sendMove(nx, ny, direction)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, []) // localSpriteRef identity is stable; .current is read at call-time
}
