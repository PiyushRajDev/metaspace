import * as PIXI from 'pixi.js'
import { Player } from '@metaspace/shared'
import { Direction } from '../types/runtime'
import { PlayerTextureAtlas } from './playerSpriteSheet'

export class PlayerEntity {
  readonly container = new PIXI.Container()
  readonly sprite: PIXI.Sprite
  readonly label: PIXI.Text
  readonly userId: string
  readonly username: string
  readonly avatarSeed: string
  readonly isLocal: boolean

  tileX: number
  tileY: number
  direction: Direction

  private targetPxX: number
  private targetPxY: number
  private moving = false
  private animationTime = 0
  private walkFrameIndex = 0

  constructor(
    player: Player,
    private readonly tileSize: number,
    private readonly atlas: PlayerTextureAtlas,
    isLocal: boolean,
  ) {
    this.userId = player.userId
    this.username = player.username
    this.avatarSeed = player.avatarSeed
    this.isLocal = isLocal
    this.tileX = player.x
    this.tileY = player.y
    this.direction = player.direction

    const position = this.toWorldPx(player.x, player.y)
    this.targetPxX = position.x
    this.targetPxY = position.y

    const shadow = new PIXI.Graphics()
    shadow.ellipse(0, 9, this.tileSize * 0.22, this.tileSize * 0.11)
    shadow.fill({ color: 0x0f172a, alpha: 0.3 })
    this.container.addChild(shadow)

    this.sprite = new PIXI.Sprite(this.atlas[this.direction].idle)
    this.sprite.anchor.set(0.5, 0.85)
    this.sprite.width = this.tileSize
    this.sprite.height = this.tileSize
    this.container.addChild(this.sprite)

    this.label = new PIXI.Text(player.username, {
      fontSize: 10,
      fill: isLocal ? '#C4B5FD' : '#E2E8F0',
      fontWeight: '600',
      stroke: { color: '#0F172A', width: 2 },
    })
    this.label.anchor.set(0.5, 1)
    this.label.position.set(0, -12)
    this.container.addChild(this.label)

    if (isLocal) {
      const ring = new PIXI.Graphics()
      ring.circle(0, 0, this.tileSize * 0.45)
      ring.stroke({ color: 0xc4b5fd, width: 2, alpha: 0.8 })
      this.container.addChildAt(ring, 0)
    }

    this.container.position.set(position.x, position.y)
  }

  private toWorldPx(tileX: number, tileY: number): { x: number; y: number } {
    return {
      x: tileX * this.tileSize + this.tileSize * 0.5,
      y: tileY * this.tileSize + this.tileSize * 0.86,
    }
  }

  private updateTexture(): void {
    const frameSet = this.atlas[this.direction]
    if (!this.moving) {
      this.sprite.texture = frameSet.idle
      return
    }
    this.sprite.texture = this.walkFrameIndex === 0 ? frameSet.walkA : frameSet.walkB
  }

  setPredictedTarget(tileX: number, tileY: number, direction: Direction): void {
    this.tileX = tileX
    this.tileY = tileY
    this.direction = direction
    const target = this.toWorldPx(tileX, tileY)
    this.targetPxX = target.x
    this.targetPxY = target.y
    this.moving = true
  }

  reconcileAuthoritative(tileX: number, tileY: number, direction: Direction): void {
    this.direction = direction
    const target = this.toWorldPx(tileX, tileY)
    const dx = Math.abs(target.x - this.targetPxX)
    const dy = Math.abs(target.y - this.targetPxY)

    this.tileX = tileX
    this.tileY = tileY
    this.targetPxX = target.x
    this.targetPxY = target.y

    // Large correction should snap to avoid drift accumulation.
    if (dx > this.tileSize * 1.25 || dy > this.tileSize * 1.25) {
      this.container.position.set(target.x, target.y)
    }
    this.moving = true
  }

  hardSet(tileX: number, tileY: number, direction: Direction): void {
    this.tileX = tileX
    this.tileY = tileY
    this.direction = direction
    const target = this.toWorldPx(tileX, tileY)
    this.targetPxX = target.x
    this.targetPxY = target.y
    this.container.position.set(target.x, target.y)
    this.moving = false
    this.walkFrameIndex = 0
    this.updateTexture()
  }

  tick(deltaMs: number): void {
    const pxLerp = 0.22
    this.container.x += (this.targetPxX - this.container.x) * pxLerp
    this.container.y += (this.targetPxY - this.container.y) * pxLerp

    const nearTarget =
      Math.abs(this.targetPxX - this.container.x) < 0.7 &&
      Math.abs(this.targetPxY - this.container.y) < 0.7

    if (nearTarget) {
      this.container.position.set(this.targetPxX, this.targetPxY)
      this.moving = false
    }

    if (this.moving) {
      this.animationTime += deltaMs
      if (this.animationTime >= 120) {
        this.animationTime = 0
        this.walkFrameIndex = this.walkFrameIndex === 0 ? 1 : 0
      }
    } else {
      this.animationTime = 0
      this.walkFrameIndex = 0
    }

    this.updateTexture()
  }

  isAtTarget(threshold = 1): boolean {
    return (
      Math.abs(this.targetPxX - this.container.x) <= threshold &&
      Math.abs(this.targetPxY - this.container.y) <= threshold
    )
  }

  destroy(): void {
    this.container.destroy({ children: true })
  }
}
