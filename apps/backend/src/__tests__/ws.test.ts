import http from 'http'
import { AddressInfo } from 'net'
import { WebSocket } from 'ws'
import { ServerMessageSchema } from '@metaspace/shared'
import { createWsServer } from '../ws/wsHandler.js'
import { roomManager } from '../ws/roomManager.js'
import { prisma as serverPrisma } from '../db.js'
import { cleanDb, makeToken, prisma } from './helpers.js'

type Message = { type: string } & Record<string, any>

let server: http.Server
let url: string
let spaceId: string
let token: string
let userId: string
const sockets: WebSocket[] = []

beforeAll(async () => {
  server = http.createServer()
  createWsServer(server)
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}`
})

beforeEach(async () => {
  await cleanDb()
  const user = await prisma.user.create({
    data: { email: 'a@example.com', username: 'ann', passwordHash: 'x' },
  })
  const space = await prisma.space.create({
    data: { name: 'Office', slug: 'office', ownerId: user.id, width: 10, height: 10 },
  })
  userId = user.id
  spaceId = space.id
  token = makeToken(user.id)
})

afterEach(async () => {
  jest.restoreAllMocks()
  for (const ws of sockets.splice(0)) ws.terminate()
  await wait(50)
})

afterAll(async () => {
  server.close()
  await prisma.$disconnect()
  await serverPrisma.$disconnect()
})

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

async function open() {
  const ws = new WebSocket(url)
  sockets.push(ws)
  const inbox: Message[] = []
  ws.on('message', raw => inbox.push(JSON.parse(raw.toString())))
  await new Promise(resolve => ws.once('open', resolve))

  return {
    ws,
    inbox,
    send: (msg: object) => ws.send(JSON.stringify(msg)),
    async next(type: string): Promise<Message> {
      for (let i = 0; i < 100; i++) {
        const index = inbox.findIndex(m => m.type === type)
        if (index >= 0) return inbox.splice(index, 1)[0]
        await wait(10)
      }
      throw new Error(`No ${type} message arrived`)
    },
  }
}

async function join() {
  const client = await open()
  client.send({ type: 'JOIN', spaceId, token })
  await client.next('ROOM_STATE')
  return client
}

const position = () => {
  const { x, y } = roomManager.getPlayers(spaceId)[0]
  return { x, y }
}

it('sends a furnished room in a form the client accepts', async () => {
  await prisma.mapElement.create({ data: { spaceId, type: 'desk', x: 1, y: 1, width: 1, height: 1 } })
  const client = await open()
  client.send({ type: 'JOIN', spaceId, token })
  const state = await client.next('ROOM_STATE')
  // The browser drops messages that do not match this schema.
  expect(ServerMessageSchema.safeParse(state).success).toBe(true)
  expect(state.elements).toHaveLength(1)
})

it('rejects a bad token', async () => {
  const client = await open()
  client.send({ type: 'JOIN', spaceId, token: 'nope' })
  expect((await client.next('ERROR')).code).toBe('UNAUTHORIZED')
})

it('reports a database failure during JOIN instead of crashing', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  jest.spyOn(serverPrisma.space, 'findUnique').mockRejectedValueOnce(new Error('db down') as never)
  const client = await open()
  client.send({ type: 'JOIN', spaceId, token })
  expect((await client.next('ERROR')).code).toBe('INTERNAL')
})

it('does not leave a ghost player when the socket closes during JOIN', async () => {
  const client = await open()
  client.send({ type: 'JOIN', spaceId, token })
  client.ws.terminate()
  await wait(200)
  expect(roomManager.getPlayers(spaceId)).toHaveLength(0)
})

it('keeps the player when an older tab closes after a newer one joined', async () => {
  const first = await join()
  const second = await join()
  first.ws.terminate()
  await wait(100)
  expect(roomManager.getPlayers(spaceId).map(p => p.userId)).toEqual([userId])
  expect(second.ws.readyState).toBe(WebSocket.OPEN)
})

it('accepts a one-tile step and refuses a teleport', async () => {
  const client = await join()
  const start = position()
  const step = { x: start.x > 0 ? start.x - 1 : 1, y: start.y }
  client.send({ type: 'MOVE', ...step, direction: 'left' })
  await wait(50)
  expect(position()).toEqual(step)

  client.send({ type: 'MOVE', x: step.x > 4 ? 0 : 9, y: step.y, direction: 'right' })
  await wait(50)
  expect(position()).toEqual(step)
})

it('refuses positions between tiles', async () => {
  const client = await join()
  const start = position()
  client.send({ type: 'MOVE', x: start.x, y: start.y + 0.5, direction: 'down' })
  expect((await client.next('ERROR')).code).toBe('INVALID_MESSAGE')
})
