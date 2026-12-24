import http from 'http'
import { WebSocket, WebSocketServer } from 'ws'
import jwt from 'jsonwebtoken'
import { ClientMessage, ClientMessageSchema, MapElement, Player } from '@metaspace/shared'
import { config } from '../config.js'
import { prisma } from '../db.js'
import { toMapElement } from '../services/spaces.service.js'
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
  const meta = el.metadata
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
  // Without a limit, ws accepts messages of up to 100 MB.
  const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 })

  wss.on('connection', (ws: WebSocket) => {
    let session: { userId: string; spaceId: string } | null = null
    let joining = false

    async function join(msg: Extract<ClientMessage, { type: 'JOIN' }>): Promise<void> {
      let userId: string
      try {
        userId = (jwt.verify(msg.token, config.JWT_SECRET) as { userId: string }).userId
      } catch {
        send(ws, { type: 'ERROR', code: 'UNAUTHORIZED', message: 'Invalid token' })
        ws.close()
        return
      }

      const [space, user] = await Promise.all([
        prisma.space.findUnique({ where: { id: msg.spaceId }, include: { elements: true } }),
        prisma.user.findUnique({ where: { id: userId } }),
      ])

      // The client may have gone while we were waiting for the database. Its
      // close event has already fired, so nothing would remove the player.
      if (ws.readyState !== WebSocket.OPEN) return

      if (!space || !user) {
        send(ws, { type: 'ERROR', code: 'NOT_FOUND', message: 'Space or user not found' })
        ws.close()
        return
      }

      const spaceId = space.id
      const elements = space.elements.map(toMapElement)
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
      const previous = roomManager.addPlayer(spaceId, player, ws)
      session = { userId, spaceId }

      // The old tab stays connected but inactive. Closing it would make it
      // reconnect and take the space back.
      if (previous) {
        send(previous, { type: 'ERROR', code: 'REPLACED', message: 'This space was opened in another tab' })
      }

      send(ws, { type: 'ROOM_STATE', players: roomManager.getPlayers(spaceId), elements })
      roomManager.broadcast(spaceId, { type: 'PLAYER_JOINED', player }, userId)
    }

    function move({ x, y, direction }: Extract<ClientMessage, { type: 'MOVE' }>): void {
      if (!session) return
      const { userId, spaceId } = session
      if (!roomManager.isCurrent(spaceId, userId, ws)) return

      const room = roomManager.getRoom(spaceId)!
      const player = roomManager.getPlayer(spaceId, userId)!
      const distance = Math.abs(x - player.x) + Math.abs(y - player.y)
      const inside = x >= 0 && x < room.width && y >= 0 && y < room.height

      if (distance > 1 || !inside || isBlocked(x, y, room.elements)) {
        // The client has already drawn the step, so send it back to where the
        // server has it.
        send(ws, { type: 'PLAYER_MOVED', userId, x: player.x, y: player.y, direction: player.direction })
        return
      }

      roomManager.movePlayer(spaceId, userId, x, y, direction)
      roomManager.broadcast(spaceId, { type: 'PLAYER_MOVED', userId, x, y, direction }, userId)
    }

    function leave(): void {
      if (!session) return
      const { userId, spaceId } = session
      session = null
      if (roomManager.removePlayer(spaceId, userId, ws)) {
        roomManager.broadcast(spaceId, { type: 'PLAYER_LEFT', userId })
      }
    }

    ws.on('message', (raw) => {
      let msg: ClientMessage
      try {
        msg = ClientMessageSchema.parse(JSON.parse(raw.toString()))
      } catch {
        send(ws, { type: 'ERROR', code: 'INVALID_MESSAGE', message: 'Invalid message format' })
        return
      }

      switch (msg.type) {
        case 'JOIN':
          if (session || joining) {
            send(ws, { type: 'ERROR', code: 'ALREADY_JOINED', message: 'Already in a space' })
            return
          }
          joining = true
          // An unhandled rejection here would stop the whole server.
          join(msg)
            .catch((err: unknown) => {
              console.error('[WS] JOIN failed:', err)
              send(ws, { type: 'ERROR', code: 'INTERNAL', message: 'Could not join the space' })
              ws.close()
            })
            .finally(() => { joining = false })
          break

        case 'MOVE':
          move(msg)
          break

        case 'STOP':
          if (session) {
            roomManager.broadcast(session.spaceId, { type: 'PLAYER_STOPPED', userId: session.userId }, session.userId)
          }
          break

        case 'LEAVE':
          leave()
          ws.close()
          break
      }
    })

    ws.on('close', leave)

    ws.on('error', (err) => {
      console.error('[WS] connection error:', err.message)
    })
  })

  return wss
}
