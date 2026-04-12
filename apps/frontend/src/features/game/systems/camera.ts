import * as PIXI from 'pixi.js'

export class CameraSystem {
  private viewportWidth = 1
  private viewportHeight = 1
  private worldWidth = 1
  private worldHeight = 1
  private lerp = 0.14

  constructor(private readonly cameraRoot: PIXI.Container) {}

  setViewport(width: number, height: number): void {
    this.viewportWidth = width
    this.viewportHeight = height
  }

  setWorldBounds(width: number, height: number): void {
    this.worldWidth = Math.max(1, width)
    this.worldHeight = Math.max(1, height)
  }

  snapTo(targetX: number, targetY: number): void {
    const { x, y } = this.computeClampedOffset(targetX, targetY)
    this.cameraRoot.position.set(x, y)
  }

  update(targetX: number, targetY: number): void {
    const { x, y } = this.computeClampedOffset(targetX, targetY)
    this.cameraRoot.x += (x - this.cameraRoot.x) * this.lerp
    this.cameraRoot.y += (y - this.cameraRoot.y) * this.lerp
  }

  private computeClampedOffset(targetX: number, targetY: number): { x: number; y: number } {
    let desiredX = this.viewportWidth / 2 - targetX
    let desiredY = this.viewportHeight / 2 - targetY

    if (this.worldWidth <= this.viewportWidth) {
      desiredX = (this.viewportWidth - this.worldWidth) / 2
    } else {
      const minX = this.viewportWidth - this.worldWidth
      const maxX = 0
      desiredX = Math.min(maxX, Math.max(minX, desiredX))
    }

    if (this.worldHeight <= this.viewportHeight) {
      desiredY = (this.viewportHeight - this.worldHeight) / 2
    } else {
      const minY = this.viewportHeight - this.worldHeight
      const maxY = 0
      desiredY = Math.min(maxY, Math.max(minY, desiredY))
    }

    return { x: desiredX, y: desiredY }
  }
}

