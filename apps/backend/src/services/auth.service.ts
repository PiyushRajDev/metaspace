import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import { RegisterInput, LoginInput, AuthResponse } from '@metaspace/shared'
import { config } from '../config.js'

const prisma = new PrismaClient()

function signToken(userId: string): string {
  return jwt.sign({ userId }, config.JWT_SECRET, { expiresIn: '7d' })
}

function formatUser(user: { id: string; email: string; username: string; avatarSeed: string; createdAt: Date }) {
  return { id: user.id, email: user.email, username: user.username, avatarSeed: user.avatarSeed, createdAt: user.createdAt.toISOString() }
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { username: input.username }] },
  })
  if (existing) {
    throw Object.assign(new Error('Email or username already taken'), { status: 409 })
  }
  const passwordHash = await bcrypt.hash(input.password, 10)
  const user = await prisma.user.create({
    data: { email: input.email, username: input.username, passwordHash },
  })
  return { token: signToken(user.id), user: formatUser(user) }
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({ where: { email: input.email } })
  if (!user?.passwordHash) {
    throw Object.assign(new Error('Invalid credentials'), { status: 401 })
  }
  const valid = await bcrypt.compare(input.password, user.passwordHash)
  if (!valid) {
    throw Object.assign(new Error('Invalid credentials'), { status: 401 })
  }
  return { token: signToken(user.id), user: formatUser(user) }
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
  return formatUser(user)
}

export async function findOrCreateGoogleUser(profile: { id: string; emails?: { value: string }[]; displayName: string }): Promise<AuthResponse> {
  const email = profile.emails?.[0]?.value
  if (!email) throw new Error('No email from Google')

  let user = await prisma.user.findUnique({ where: { googleId: profile.id } })
  if (!user) {
    user = await prisma.user.findUnique({ where: { email } })
    if (user) {
      user = await prisma.user.update({ where: { id: user.id }, data: { googleId: profile.id } })
    } else {
      const username = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 20)
      const uniqueUsername = `${username}_${Math.random().toString(36).slice(2, 6)}`
      user = await prisma.user.create({ data: { email, username: uniqueUsername, googleId: profile.id } })
    }
  }
  return { token: signToken(user.id), user: formatUser(user) }
}
