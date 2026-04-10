import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import jwt from 'jsonwebtoken'

export const prisma = new PrismaClient()

export async function cleanDb() {
  await prisma.mapElement.deleteMany()
  await prisma.spaceMember.deleteMany()
  await prisma.space.deleteMany()
  await prisma.user.deleteMany()
}

export function makeToken(userId: string, secret = process.env.JWT_SECRET || 'test-secret') {
  return jwt.sign({ userId }, secret, { expiresIn: '1d' })
}
