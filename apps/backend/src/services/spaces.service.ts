import { CreateSpaceInput, MapElementInput } from '@metaspace/shared'
import { Prisma } from '@prisma/client'
import { prisma } from '../db.js'

function slugify(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return slug || 'space' // names with no Latin letters or digits, such as Hindi ones
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base
  let i = 0
  while (await prisma.space.findUnique({ where: { slug } })) {
    slug = `${base}-${++i}`
  }
  return slug
}

export async function createSpace(ownerId: string, input: CreateSpaceInput) {
  const slug = await uniqueSlug(slugify(input.name))
  return prisma.space.create({
    data: { name: input.name, slug, ownerId, width: input.width ?? 40, height: input.height ?? 30 },
  })
}

export async function listSpaces(userId: string) {
  return prisma.space.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: 'desc' },
  })
}

export async function getSpaceBySlug(slug: string) {
  return prisma.space.findUnique({
    where: { slug },
    include: { elements: true },
  })
}

export async function deleteSpace(id: string, userId: string) {
  const space = await prisma.space.findUnique({ where: { id } })
  if (!space) throw Object.assign(new Error('Space not found'), { status: 404 })
  if (space.ownerId !== userId) throw Object.assign(new Error('Forbidden'), { status: 403 })
  await prisma.space.delete({ where: { id } })
}

export async function saveElements(spaceId: string, userId: string, elements: MapElementInput[]) {
  const space = await prisma.space.findUnique({ where: { id: spaceId } })
  if (!space) throw Object.assign(new Error('Space not found'), { status: 404 })
  if (space.ownerId !== userId) throw Object.assign(new Error('Forbidden'), { status: 403 })

  // One transaction, so a failed insert cannot leave the owner with an empty map.
  const [, , saved] = await prisma.$transaction([
    prisma.mapElement.deleteMany({ where: { spaceId } }),
    prisma.mapElement.createMany({
      data: elements.map(e => ({ ...e, spaceId, metadata: e.metadata !== undefined ? (e.metadata as Prisma.InputJsonValue) : Prisma.JsonNull })),
    }),
    prisma.mapElement.findMany({ where: { spaceId } }),
  ])
  return saved
}

export async function getElements(spaceId: string) {
  return prisma.mapElement.findMany({ where: { spaceId } })
}
