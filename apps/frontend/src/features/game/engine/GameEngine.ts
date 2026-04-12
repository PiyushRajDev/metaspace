import * as PIXI from 'pixi.js'
import { MapElement, Player } from '@metaspace/shared'
import { PlayerEntity } from '../entities/playerEntity'
import { getPlayerTextureAtlas } from '../entities/playerSpriteSheet'
import { Direction, LoadedWorldMap } from '../types/runtime'
import { CameraSystem } from '../systems/camera'
import { isBlockedTile } from '../systems/collision'
import { InputSystem } from '../systems/input'
import { buildWorldMapJson, loadWorldMapFromJson, splitWorldElements } from '../systems/worldMap'
import { createLayerGraph, GameLayers } from './layers'

const DIRECTION_DELTAS: Record<Direction, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
}

const OBJECT_COLORS: Record<string, number> = {
  desk: 0x78350f,
  chair: 0x7c3aed,
  plant: 0x16a34a,
  door: 0x9a3412,
  window: 0x0ea5e9,
  floor: 0x94a3b8,
}

interface GameEngineOptions {
  container: HTMLDivElement
  widthTiles: number
  heightTiles: number
  tileSize: number
  initialElements: MapElement[]
  onLocalMoveIntent: (x: number, y: number, direction: Direction) => void
  onBlockedMove?: () => void
}

export class GameEngine {
  private readonly app = new PIXI.Application()
  private layers: GameLayers | null = null
  private worldMap: LoadedWorldMap
  private readonly players = new Map<string, PlayerEntity>()
  private readonly input = new InputSystem()
  private readonly moveCooldownMs = 110
  private moveAllowedAt = 0
  private localUserId: string | null = null
  private camera: CameraSystem | null = null
  private blockedFx: { graphic: PIXI.Graphics; ttl: number } | null = null
  private destroyed = false
  private readonly textureAtlas = getPlayerTextureAtlas()

  private constructor(private readonly options: GameEngineOptions) {
    const worldJson = buildWorldMapJson(
      { width: options.widthTiles, height: options.heightTiles, tileSize: options.tileSize },
      options.initialElements,
    )
    const serialized = JSON.stringify(worldJson)
    this.worldMap = loadWorldMapFromJson(serialized)
  }

  static async create(options: GameEngineOptions): Promise<GameEngine> {
    const engine = new GameEngine(options)
    await engine.init()
    return engine
  }

  private async init(): Promise<void> {
    await this.app.init({
      resizeTo: this.options.container,
      antialias: false,
      background: '#dbe2ea',
      preference: 'webgl',
      powerPreference: 'high-performance',
    })

    if (this.destroyed) {
      this.app.destroy(true, { children: true })
      return
    }

    this.options.container.appendChild(this.app.canvas)
    this.layers = createLayerGraph(this.app.stage)
    this.camera = new CameraSystem(this.layers.cameraRoot)
    this.camera.setWorldBounds(
      this.worldMap.width * this.worldMap.tileSize,
      this.worldMap.height * this.worldMap.tileSize,
    )

    this.renderWorld(this.worldMap.elements)
    this.input.attach()

    this.app.ticker.add((ticker) => {
      const deltaMs = ticker.deltaTime * (1000 / 60)
      this.tick(deltaMs)
    })
  }

  private renderWorld(elements: MapElement[]): void {
    if (!this.layers) return

    this.layers.worldFloorLayer.removeChildren()
    this.layers.worldWallLayer.removeChildren()
    this.layers.worldObjectBackLayer.removeChildren()
    this.layers.worldObjectFrontLayer.removeChildren()

    const worldWidthPx = this.worldMap.width * this.worldMap.tileSize
    const worldHeightPx = this.worldMap.height * this.worldMap.tileSize

    // Floor tiles
    const floor = new PIXI.Graphics()
    for (let y = 0; y < this.worldMap.height; y++) {
      for (let x = 0; x < this.worldMap.width; x++) {
        const color = (x + y) % 2 === 0 ? 0xe2e8f0 : 0xd9e2ec
        floor.rect(
          x * this.worldMap.tileSize,
          y * this.worldMap.tileSize,
          this.worldMap.tileSize,
          this.worldMap.tileSize,
        )
        floor.fill({ color })
      }
    }
    floor.stroke({ color: 0xcbd5e1, width: 1, alpha: 0.45 })
    this.layers.worldFloorLayer.addChild(floor)

    // Slight atmospheric vignette layer for depth.
    const atmosphere = new PIXI.Graphics()
    atmosphere.rect(0, 0, worldWidthPx, worldHeightPx)
    atmosphere.fill({ color: 0x0f172a, alpha: 0.04 })
    this.layers.worldFloorLayer.addChild(atmosphere)

    const { walls, objects } = splitWorldElements(elements)

    const wallsLayer = new PIXI.Graphics()
    for (const wall of walls) {
      wallsLayer.roundRect(
        wall.x * this.worldMap.tileSize,
        wall.y * this.worldMap.tileSize,
        wall.width * this.worldMap.tileSize,
        wall.height * this.worldMap.tileSize,
        4,
      )
      wallsLayer.fill({ color: 0x334155 })
    }
    wallsLayer.stroke({ color: 0x1e293b, width: 1 })
    this.layers.worldWallLayer.addChild(wallsLayer)

    for (const object of objects) {
      const color = OBJECT_COLORS[object.type] ?? 0x64748b
      const x = object.x * this.worldMap.tileSize
      const y = object.y * this.worldMap.tileSize
      const w = object.width * this.worldMap.tileSize
      const h = object.height * this.worldMap.tileSize

      const back = new PIXI.Graphics()
      back.roundRect(x, y + h * 0.25, w, h * 0.75, 3)
      back.fill({ color, alpha: 0.9 })
      this.layers.worldObjectBackLayer.addChild(back)

      const front = new PIXI.Graphics()
      front.roundRect(x, y, w, Math.max(4, h * 0.3), 3)
      front.fill({ color: 0x0f172a, alpha: 0.14 })
      this.layers.worldObjectFrontLayer.addChild(front)
    }
  }

  private tick(deltaMs: number): void {
    if (!this.layers || !this.camera) return
    this.camera.setViewport(this.app.renderer.width, this.app.renderer.height)

    this.processLocalMovement()
    this.tickPlayers(deltaMs)
    this.tickBlockedFx(deltaMs)
    this.sortPlayerLayerByY()
    this.followLocalPlayer()
  }

  private processLocalMovement(): void {
    const localId = this.localUserId
    if (!localId) return

    const local = this.players.get(localId)
    if (!local) return

    const now = performance.now()
    if (now < this.moveAllowedAt) return
    if (!local.isAtTarget(1.2)) return

    const direction = this.input.getMoveDirection()
    if (!direction) return

    const { dx, dy } = DIRECTION_DELTAS[direction]
    const nextX = local.tileX + dx
    const nextY = local.tileY + dy

    this.moveAllowedAt = now + this.moveCooldownMs
    if (isBlockedTile(this.worldMap, nextX, nextY)) {
      this.flashBlockedTile(nextX, nextY)
      this.options.onBlockedMove?.()
      return
    }

    local.setPredictedTarget(nextX, nextY, direction)
    this.options.onLocalMoveIntent(nextX, nextY, direction)
  }

  private tickPlayers(deltaMs: number): void {
    for (const player of this.players.values()) {
      player.tick(deltaMs)
    }
  }

  private tickBlockedFx(deltaMs: number): void {
    if (!this.blockedFx) return
    this.blockedFx.ttl -= deltaMs
    this.blockedFx.graphic.alpha = Math.max(0, this.blockedFx.ttl / 260)
    if (this.blockedFx.ttl <= 0) {
      this.blockedFx.graphic.parent?.removeChild(this.blockedFx.graphic)
      this.blockedFx.graphic.destroy()
      this.blockedFx = null
    }
  }

  private sortPlayerLayerByY(): void {
    if (!this.layers) return
    this.layers.playerLayer.children.sort((a, b) => a.y - b.y)
  }

  private followLocalPlayer(): void {
    if (!this.camera || !this.localUserId) return
    const local = this.players.get(this.localUserId)
    if (!local) return
    this.camera.update(local.container.x, local.container.y)
  }

  private flashBlockedTile(tileX: number, tileY: number): void {
    if (!this.layers) return
    if (this.blockedFx) {
      this.blockedFx.graphic.parent?.removeChild(this.blockedFx.graphic)
      this.blockedFx.graphic.destroy()
      this.blockedFx = null
    }

    const fx = new PIXI.Graphics()
    fx.roundRect(
      tileX * this.worldMap.tileSize,
      tileY * this.worldMap.tileSize,
      this.worldMap.tileSize,
      this.worldMap.tileSize,
      4,
    )
    fx.fill({ color: 0xef4444, alpha: 0.25 })
    fx.stroke({ color: 0xef4444, width: 2, alpha: 0.8 })
    this.layers.fxLayer.addChild(fx)
    this.blockedFx = { graphic: fx, ttl: 260 }
  }

  setLocalUserId(userId: string): void {
    this.localUserId = userId
    const local = this.players.get(userId)
    if (local && this.camera) {
      this.camera.snapTo(local.container.x, local.container.y)
    }
  }

  setRoomState(players: Player[], elements: MapElement[]): void {
    const mapJson = buildWorldMapJson(
      { width: this.options.widthTiles, height: this.options.heightTiles, tileSize: this.options.tileSize },
      elements,
    )
    this.worldMap = loadWorldMapFromJson(mapJson)
    this.renderWorld(elements)

    const incoming = new Set(players.map((player) => player.userId))
    for (const [userId, playerEntity] of this.players) {
      if (!incoming.has(userId)) {
        this.layers?.playerLayer.removeChild(playerEntity.container)
        playerEntity.destroy()
        this.players.delete(userId)
      }
    }

    for (const player of players) {
      const existing = this.players.get(player.userId)
      if (existing) {
        existing.hardSet(player.x, player.y, player.direction)
      } else {
        this.addPlayerEntity(player)
      }
    }

    if (this.localUserId) {
      const local = this.players.get(this.localUserId)
      if (local && this.camera) {
        this.camera.snapTo(local.container.x, local.container.y)
      }
    }
  }

  addOrUpdatePlayer(player: Player): void {
    const existing = this.players.get(player.userId)
    if (!existing) {
      this.addPlayerEntity(player)
      return
    }
    existing.reconcileAuthoritative(player.x, player.y, player.direction)
  }

  applyMovement(userId: string, x: number, y: number, direction: Direction): void {
    const player = this.players.get(userId)
    if (!player) return
    player.reconcileAuthoritative(x, y, direction)
  }

  removePlayer(userId: string): void {
    const player = this.players.get(userId)
    if (!player) return
    this.layers?.playerLayer.removeChild(player.container)
    player.destroy()
    this.players.delete(userId)
  }

  private addPlayerEntity(player: Player): void {
    if (!this.layers) return
    const isLocal = this.localUserId === player.userId
    const entity = new PlayerEntity(player, this.worldMap.tileSize, this.textureAtlas, isLocal)
    this.layers.playerLayer.addChild(entity.container)
    this.players.set(player.userId, entity)
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true

    this.input.detach()
    this.players.forEach((player) => player.destroy())
    this.players.clear()
    this.app.ticker.stop()
    this.app.destroy(true, { children: true })
  }
}

