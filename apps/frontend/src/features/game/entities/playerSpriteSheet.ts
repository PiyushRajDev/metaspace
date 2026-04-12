import * as PIXI from 'pixi.js'
import { Direction } from '../types/runtime'

interface DirectionTextureSet {
  idle: PIXI.Texture
  walkA: PIXI.Texture
  walkB: PIXI.Texture
}

export type PlayerTextureAtlas = Record<Direction, DirectionTextureSet>

const FRAME_SIZE = 32
const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up']
const FRAMES_PER_DIRECTION = 3
const SPRITE_COLORS = ['#6D28D9', '#0EA5E9', '#22C55E', '#F97316', '#E11D48', '#14B8A6']

let cachedAtlas: PlayerTextureAtlas | null = null

function drawFrame(
  ctx: CanvasRenderingContext2D,
  direction: Direction,
  frame: number,
  x: number,
  y: number,
): void {
  const color = SPRITE_COLORS[(direction.charCodeAt(0) + frame) % SPRITE_COLORS.length]
  const centerX = x + FRAME_SIZE / 2
  const headY = y + 8
  const bodyY = y + 15
  const legOffset = frame === 1 ? -2 : frame === 2 ? 2 : 0

  ctx.clearRect(x, y, FRAME_SIZE, FRAME_SIZE)

  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)'
  ctx.beginPath()
  ctx.ellipse(centerX, y + 27, 8, 3, 0, 0, Math.PI * 2)
  ctx.fill()

  // Body
  ctx.fillStyle = color
  ctx.fillRect(centerX - 6, bodyY, 12, 11)

  // Head
  ctx.fillStyle = '#FCD7B8'
  ctx.beginPath()
  ctx.arc(centerX, headY, 5, 0, Math.PI * 2)
  ctx.fill()

  // Eyes to indicate direction
  ctx.fillStyle = '#0F172A'
  if (direction === 'down') {
    ctx.fillRect(centerX - 3, headY - 1, 1, 1)
    ctx.fillRect(centerX + 2, headY - 1, 1, 1)
  } else if (direction === 'up') {
    ctx.fillRect(centerX - 3, headY - 3, 1, 1)
    ctx.fillRect(centerX + 2, headY - 3, 1, 1)
  } else if (direction === 'left') {
    ctx.fillRect(centerX - 4, headY - 1, 1, 1)
  } else {
    ctx.fillRect(centerX + 3, headY - 1, 1, 1)
  }

  // Legs
  ctx.fillStyle = '#1E293B'
  ctx.fillRect(centerX - 5, y + 24, 3, 6 + Math.max(0, -legOffset))
  ctx.fillRect(centerX + 2, y + 24, 3, 6 + Math.max(0, legOffset))
}

function buildSheetCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = FRAME_SIZE * FRAMES_PER_DIRECTION
  canvas.height = FRAME_SIZE * DIRECTIONS.length

  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  for (let row = 0; row < DIRECTIONS.length; row++) {
    for (let frame = 0; frame < FRAMES_PER_DIRECTION; frame++) {
      drawFrame(ctx, DIRECTIONS[row], frame, frame * FRAME_SIZE, row * FRAME_SIZE)
    }
  }

  return canvas
}

function createFrameTexture(
  sheetCanvas: HTMLCanvasElement,
  sx: number,
  sy: number,
): PIXI.Texture {
  const frameCanvas = document.createElement('canvas')
  frameCanvas.width = FRAME_SIZE
  frameCanvas.height = FRAME_SIZE
  const frameCtx = frameCanvas.getContext('2d')
  if (frameCtx) {
    frameCtx.drawImage(
      sheetCanvas,
      sx,
      sy,
      FRAME_SIZE,
      FRAME_SIZE,
      0,
      0,
      FRAME_SIZE,
      FRAME_SIZE,
    )
  }
  return PIXI.Texture.from(frameCanvas)
}

export function getPlayerTextureAtlas(): PlayerTextureAtlas {
  if (cachedAtlas) return cachedAtlas

  const sheetCanvas = buildSheetCanvas()
  const atlas: Partial<PlayerTextureAtlas> = {}

  for (let row = 0; row < DIRECTIONS.length; row++) {
    const direction = DIRECTIONS[row]
    atlas[direction] = {
      idle: createFrameTexture(sheetCanvas, 0, row * FRAME_SIZE),
      walkA: createFrameTexture(sheetCanvas, FRAME_SIZE, row * FRAME_SIZE),
      walkB: createFrameTexture(sheetCanvas, FRAME_SIZE * 2, row * FRAME_SIZE),
    }
  }

  cachedAtlas = atlas as PlayerTextureAtlas
  return cachedAtlas
}

