import { Direction } from '../types/runtime'

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: 'up',
  w: 'up',
  W: 'up',
  ArrowDown: 'down',
  s: 'down',
  S: 'down',
  ArrowLeft: 'left',
  a: 'left',
  A: 'left',
  ArrowRight: 'right',
  d: 'right',
  D: 'right',
}

export class InputSystem {
  private active = new Set<Direction>()
  private recency: Direction[] = []
  private attached = false

  private onKeyDown = (event: KeyboardEvent) => {
    const direction = KEY_TO_DIRECTION[event.key]
    if (!direction) return

    const target = event.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return

    if (!this.active.has(direction)) {
      this.active.add(direction)
      this.recency = this.recency.filter((d) => d !== direction)
      this.recency.push(direction)
    }
  }

  private onKeyUp = (event: KeyboardEvent) => {
    const direction = KEY_TO_DIRECTION[event.key]
    if (!direction) return
    this.active.delete(direction)
    this.recency = this.recency.filter((d) => d !== direction)
  }

  private onBlur = () => {
    this.active.clear()
    this.recency = []
  }

  attach(): void {
    if (this.attached) return
    this.attached = true
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.onBlur)
  }

  detach(): void {
    if (!this.attached) return
    this.attached = false
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('blur', this.onBlur)
    this.onBlur()
  }

  getMoveDirection(): Direction | null {
    if (this.recency.length === 0) return null
    return this.recency[this.recency.length - 1] ?? null
  }
}

