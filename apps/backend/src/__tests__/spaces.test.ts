import request from 'supertest'
import { createApp } from '../app.js'
import { cleanDb, prisma, makeToken } from './helpers.js'

const app = createApp()
let userId: string
let token: string

beforeEach(async () => {
  await cleanDb()
  const user = await prisma.user.create({ data: { email: 'test@example.com', username: 'testuser', passwordHash: 'x' } })
  userId = user.id
  token = makeToken(userId)
})
afterAll(() => prisma.$disconnect())

describe('POST /api/spaces', () => {
  it('creates a space', async () => {
    const res = await request(app)
      .post('/api/spaces')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'My Office' })
    expect(res.status).toBe(201)
    expect(res.body.name).toBe('My Office')
    expect(res.body.slug).toBeTruthy()
    expect(res.body.ownerId).toBe(userId)
  })

  it('gives a usable slug to a name with no Latin letters', async () => {
    const res = await request(app)
      .post('/api/spaces')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'कार्यालय' })
    expect(res.body.slug).toBe('space')
  })

  it('requires auth', async () => {
    const res = await request(app).post('/api/spaces').send({ name: 'My Office' })
    expect(res.status).toBe(401)
  })
})

describe('GET /api/spaces', () => {
  it('lists spaces for the authenticated user', async () => {
    await request(app).post('/api/spaces').set('Authorization', `Bearer ${token}`).send({ name: 'Space 1' })
    await request(app).post('/api/spaces').set('Authorization', `Bearer ${token}`).send({ name: 'Space 2' })
    const res = await request(app).get('/api/spaces').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
  })
})

describe('DELETE /api/spaces/:id', () => {
  it('deletes a space owned by the user', async () => {
    const created = await request(app).post('/api/spaces').set('Authorization', `Bearer ${token}`).send({ name: 'Doomed' })
    const res = await request(app).delete(`/api/spaces/${created.body.id}`).set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(204)
  })

  it('returns 403 for non-owner', async () => {
    const other = await prisma.user.create({ data: { email: 'other@example.com', username: 'other', passwordHash: 'x' } })
    const otherToken = makeToken(other.id)
    const created = await request(app).post('/api/spaces').set('Authorization', `Bearer ${token}`).send({ name: 'Mine' })
    const res = await request(app).delete(`/api/spaces/${created.body.id}`).set('Authorization', `Bearer ${otherToken}`)
    expect(res.status).toBe(403)
  })
})

describe('GET /api/spaces/:slug', () => {
  it('returns space with elements for valid slug', async () => {
    const created = await request(app).post('/api/spaces').set('Authorization', `Bearer ${token}`).send({ name: 'Slug Test' })
    const slug = created.body.slug
    const res = await request(app).get(`/api/spaces/${slug}`).set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.slug).toBe(slug)
    expect(Array.isArray(res.body.elements)).toBe(true)
  })
})

describe('PUT /api/spaces/:id/elements', () => {
  it('saves elements and returns them', async () => {
    const space = await request(app).post('/api/spaces').set('Authorization', `Bearer ${token}`).send({ name: 'Builder Test' })
    const res = await request(app)
      .put(`/api/spaces/${space.body.id}/elements`)
      .set('Authorization', `Bearer ${token}`)
      .send({ elements: [{ type: 'wall', x: 0, y: 0 }, { type: 'desk', x: 2, y: 3 }] })
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
  })

  it('can save the elements it returned', async () => {
    const space = await request(app).post('/api/spaces').set('Authorization', `Bearer ${token}`).send({ name: 'Edit' })
    const url = `/api/spaces/${space.body.id}/elements`
    await request(app).put(url).set('Authorization', `Bearer ${token}`).send({ elements: [{ type: 'desk', x: 2, y: 3 }] })
    const loaded = await request(app).get(url).set('Authorization', `Bearer ${token}`)
    const again = await request(app).put(url).set('Authorization', `Bearer ${token}`).send({ elements: loaded.body })
    expect(again.status).toBe(200)
    expect(again.body).toHaveLength(1)
  })

  it('keeps the old map when a save fails', async () => {
    const space = await request(app).post('/api/spaces').set('Authorization', `Bearer ${token}`).send({ name: 'Keep' })
    const save = (elements: object[]) => request(app)
      .put(`/api/spaces/${space.body.id}/elements`)
      .set('Authorization', `Bearer ${token}`)
      .send({ elements })
    await save([{ type: 'wall', x: 0, y: 0 }])

    // Passes validation, but does not fit in a Postgres integer.
    jest.spyOn(console, 'error').mockImplementationOnce(() => {})
    const failed = await save([{ type: 'desk', x: 3_000_000_000, y: 0 }])
    expect(failed.status).toBe(500)
    expect(failed.body).toEqual({ error: 'Internal server error' })

    const left = await prisma.mapElement.findMany({ where: { spaceId: space.body.id } })
    expect(left.map(e => e.type)).toEqual(['wall'])
  })
})
