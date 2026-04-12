import http from 'http'
import { WebSocket, WebSocketServer } from 'ws'
import jwt from 'jsonwebtoken'
import { ClientMessageSchema, MapElement, Player } from '@metaspace/shared'
import { config } from '../config.js'
import { prisma } from '../db.js'
import { roomManager } from './roomManager.js'

// Passability defaults — true means the tile can be walked on
const PASSABLE_DEFAULTS: Record<string, boolean> = {
  wall:   false,
  desk:   false,
  window: false,
  floor:  true,
  chair:  true,
  plant:  true,
  door:   true,
}

function isPassable(el: MapElement): boolean {
  const meta = el.metadata as Record<string, unknown> | null
  if (meta && 'passable' in meta) return Boolean(meta.passable)
  return PASSABLE_DEFAULTS[el.type] ?? true
}

function isBlocked(x: number, y: number, elements: MapElement[]): boolean {
  return elements.some(
    el => !isPassable(el) &&
          x >= el.x && x < el.x + el.width &&
          y >= el.y && y < el.y + el.height,
  )
}

function findSpawnTile(
  width: number,
  height: number,
  elements: MapElement[],
): { x: number; y: number } {
  const blocked = new Set<string>()
  for (const el of elements) {
    if (isPassable(el)) continue
    for (let dy = 0; dy < el.height; dy++) {
      for (let dx = 0; dx < el.width; dx++) {
        blocked.add(`${el.x + dx},${el.y + dy}`)
      }
    }
  }
  const free: { x: number; y: number }[] = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!blocked.has(`${x},${y}`)) free.push({ x, y })
    }
  }
  return free.length > 0 ? free[Math.floor(Math.random() * free.length)] : { x: 0, y: 0 }
}

function send(ws: WebSocket, msg: object): void {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg))
}

export function createWsServer(server: http.Server): WebSocketServer {
  const wss = new WebSocketServer({ server })

  wss.on('connection', (ws: WebSocket) => {
    let userId: string | null = null
    let spaceId: string | null = null

    ws.on('message', async (raw) => {
      let msg: ReturnType<typeof ClientMessageSchema.parse>
      try {
        msg = ClientMessageSchema.parse(JSON.parse(raw.toString()))
      } catch {
        send(ws, { type: 'ERROR', code: 'INVALID_MESSAGE', message: 'Invalid message format' })
        return
      }

      switch (msg.type) {
        case 'JOIN': {
          // Verify JWT
          try {
            const payload = jwt.verify(msg.token, config.JWT_SECRET) as { userId: string }
            userId = payload.userId
          } catch {
            send(ws, { type: 'ERROR', code: 'UNAUTHORIZED', message: 'Invalid token' })
            ws.close()
            return
          }

          const [space, user] = await Promise.all([
            prisma.space.findUnique({ where: { id: msg.spaceId }, include: { elements: true } }),
            prisma.user.findUnique({ where: { id: userId } }),
          ])

          if (!space || !user) {
            send(ws, { type: 'ERROR', code: 'NOT_FOUND', message: 'Space or user not found' })
            ws.close()
            return
          }

          spaceId = msg.spaceId
          const elements = space.elements as unknown as MapElement[]
          const spawn = findSpawnTile(space.width, space.height, elements)

          const player: Player = {
            userId,
            username: user.username,
            avatarSeed: user.avatarSeed,
            x: spawn.x,
            y: spawn.y,
            direction: 'down',
          }

          // Add player first so they appear in their own ROOM_STATE
          roomManager.getOrCreateRoom(spaceId, space.width, space.height, elements)
          roomManager.addPlayer(spaceId, player, ws)

          send(ws, {
            type: 'ROOM_STATE',
            players: roomManager.getPlayers(spaceId),
            elements,
          })

          // Broadcast to everyone else
          roomManager.broadcast(spaceId, { type: 'PLAYER_JOINED', player }, userId)
          break
        }

        case 'MOVE': {
          if (!userId || !spaceId) return
          const room = roomManager.getRoom(spaceId)
          if (!room) return

          const { x, y, direction } = msg
          if (x < 0 || x >= room.width || y < 0 || y >= room.height) return
          if (isBlocked(x, y, room.elements)) return

          roomManager.movePlayer(spaceId, userId, x, y, direction)
          roomManager.broadcast(spaceId, { type: 'PLAYER_MOVED', userId, x, y, direction }, userId)
          break
        }

        case 'STOP': {
          if (!userId || !spaceId) return
          roomManager.broadcast(spaceId, { type: 'PLAYER_STOPPED', userId }, userId)
          break
        }

        case 'LEAVE': {
          if (userId && spaceId) {
            roomManager.removePlayer(spaceId, userId)
            roomManager.broadcast(spaceId, { type: 'PLAYER_LEFT', userId })
            userId = null   // prevent double-fire from the 'close' handler
            spaceId = null
          }
          ws.close()
          break
        }
      }
    })

    ws.on('close', () => {
      if (userId && spaceId) {
        roomManager.removePlayer(spaceId, userId)
        roomManager.broadcast(spaceId, { type: 'PLAYER_LEFT', userId })
        userId = null
        spaceId = null
      }
    })

    ws.on('error', (err) => {
      console.error('[WS] connection error:', err.message)
    })
  })

  return wss
}
