import request from 'supertest'
import { createApp } from '../app.js'
import { cleanDb, prisma } from './helpers.js'

const app = createApp()

beforeEach(cleanDb)
afterAll(() => prisma.$disconnect())

describe('POST /api/auth/register', () => {
  it('creates user and returns token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'alice@example.com',
      username: 'alice',
      password: 'password123',
    })
    expect(res.status).toBe(201)
    expect(res.body.token).toBeTruthy()
    expect(res.body.user.email).toBe('alice@example.com')
  })

  it('rejects duplicate email', async () => {
    await request(app).post('/api/auth/register').send({ email: 'alice@example.com', username: 'alice', password: 'password123' })
    const res = await request(app).post('/api/auth/register').send({ email: 'alice@example.com', username: 'alice2', password: 'password123' })
    expect(res.status).toBe(409)
  })

  it('rejects invalid email', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'not-an-email', username: 'alice', password: 'password123' })
    expect(res.status).toBe(400)
  })
})

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send({ email: 'bob@example.com', username: 'bob', password: 'hunter2!' })
  })

  it('returns token for valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'bob@example.com', password: 'hunter2!' })
    expect(res.status).toBe(200)
    expect(res.body.token).toBeTruthy()
  })

  it('rejects wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'bob@example.com', password: 'wrong' })
    expect(res.status).toBe(401)
  })
})

describe('GET /api/auth/me', () => {
  it('returns user for valid token', async () => {
    const reg = await request(app).post('/api/auth/register').send({ email: 'carol@example.com', username: 'carol', password: 'password123' })
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${reg.body.token}`)
    expect(res.status).toBe(200)
    expect(res.body.email).toBe('carol@example.com')
  })

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
  })
})
