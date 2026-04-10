# Metaspace Phase 1 — Foundation + Auth + Spaces CRUD

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Working authenticated web app with space management — users can register, log in with Google, and create/delete/view spaces on a dashboard.

**Architecture:** Turborepo monorepo with `packages/shared` (Zod schemas + types), `apps/backend` (Express + Prisma), and `apps/frontend` (Next.js App Router). Auth uses JWT + Google OAuth. All API contracts are typed end-to-end through the shared package.

**Tech Stack:** Node.js, TypeScript, Express, Prisma, PostgreSQL, JWT, Passport.js, Next.js 14, Tailwind CSS, Zustand, TanStack Query v5, Axios, Framer Motion, Zod

---

## File Map

```
metaspace/
├── package.json                              # workspace root
├── turbo.json
├── tsconfig.base.json
├── .gitignore
│
├── packages/shared/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── schemas/auth.ts                   # Zod: RegisterInput, LoginInput, AuthResponse
│       ├── schemas/spaces.ts                 # Zod: CreateSpaceInput, SpaceResponse, ElementInput
│       ├── constants.ts                      # TILE_SIZE, MAX_WIDTH, MAX_HEIGHT, ELEMENT_TYPES
│       └── index.ts                          # barrel export
│
├── apps/backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── jest.config.ts
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── index.ts                          # starts HTTP + WS server
│       ├── app.ts                            # Express app (CORS, middleware, routes)
│       ├── config.ts                         # typed env vars
│       ├── middleware/
│       │   └── auth.ts                       # requireAuth middleware (JWT)
│       ├── routes/
│       │   ├── auth.ts                       # POST /register /login /logout GET /me /google
│       │   └── spaces.ts                     # GET/POST/PATCH/DELETE /spaces + /elements
│       ├── controllers/
│       │   ├── auth.controller.ts
│       │   └── spaces.controller.ts
│       ├── services/
│       │   ├── auth.service.ts               # register, login, googleCallback, signToken
│       │   └── spaces.service.ts             # CRUD + element save/load
│       └── __tests__/
│           ├── auth.test.ts
│           ├── spaces.test.ts
│           └── helpers.ts                    # test DB setup, token factory
│
└── apps/frontend/
    ├── package.json
    ├── tsconfig.json
    ├── tailwind.config.ts
    ├── next.config.ts
    └── src/
        ├── app/
        │   ├── layout.tsx                    # root: providers, fonts, Toaster
        │   ├── (marketing)/page.tsx          # landing page
        │   ├── (auth)/
        │   │   ├── layout.tsx
        │   │   ├── login/page.tsx
        │   │   └── signup/page.tsx
        │   └── (app)/
        │       ├── layout.tsx                # auth guard
        │       └── dashboard/page.tsx
        ├── features/
        │   ├── auth/
        │   │   ├── store/authStore.ts        # Zustand: token, user, setAuth, logout
        │   │   ├── hooks/useAuth.ts          # login/register mutations
        │   │   ├── hooks/useCurrentUser.ts   # React Query: GET /me
        │   │   ├── components/LoginForm.tsx
        │   │   ├── components/SignupForm.tsx
        │   │   └── components/GoogleButton.tsx
        │   └── spaces/
        │       ├── queries/spaces.queries.ts # React Query factories
        │       ├── hooks/useSpaces.ts
        │       ├── hooks/useCreateSpace.ts
        │       ├── hooks/useDeleteSpace.ts
        │       ├── components/SpaceCard.tsx
        │       ├── components/SpaceGrid.tsx
        │       ├── components/CreateSpaceModal.tsx
        │       ├── components/DeleteConfirmModal.tsx
        │       ├── components/EmptyState.tsx
        │       └── components/SpaceSkeleton.tsx
        ├── lib/
        │   ├── api/client.ts                 # Axios instance with JWT interceptor
        │   └── providers.tsx                 # QueryClientProvider + Toaster
        └── components/
            └── ui/
                ├── Button.tsx
                ├── Input.tsx
                ├── Modal.tsx
                └── Skeleton.tsx
```

---

## Task 1: Turborepo monorepo scaffold

**Files:**
- Create: `package.json`
- Create: `turbo.json`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `apps/backend/package.json`
- Create: `apps/backend/tsconfig.json`
- Create: `apps/frontend/package.json`

- [ ] **Step 1: Install Turborepo and init workspace**

```bash
npm install -g turbo
```

Create `package.json`:
```json
{
  "name": "metaspace",
  "private": true,
  "workspaces": ["apps/*", "packages/*"],
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "test": "turbo run test",
    "lint": "turbo run lint"
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.4.0"
  }
}
```

Create `turbo.json`:
```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "test": {
      "dependsOn": ["^build"]
    },
    "lint": {}
  }
}
```

Create `tsconfig.base.json`:
```json
{
  "compilerOptions": {
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "moduleResolution": "bundler",
    "target": "ES2022",
    "lib": ["ES2022"]
  }
}
```

Create `.gitignore`:
```
node_modules/
dist/
.next/
.turbo/
*.env
*.env.local
.superpowers/
```

- [ ] **Step 2: Scaffold packages/shared**

Create `packages/shared/package.json`:
```json
{
  "name": "@metaspace/shared",
  "version": "0.0.1",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch"
  },
  "dependencies": {
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "typescript": "^5.4.0"
  }
}
```

Create `packages/shared/tsconfig.json`:
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "module": "CommonJS",
    "outDir": "./dist",
    "rootDir": "./src",
    "declaration": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Scaffold apps/backend**

Create `apps/backend/package.json`:
```json
{
  "name": "@metaspace/backend",
  "version": "0.0.1",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "jest --runInBand"
  },
  "dependencies": {
    "@metaspace/shared": "*",
    "@prisma/client": "^5.14.0",
    "bcrypt": "^5.1.1",
    "cors": "^2.8.5",
    "express": "^4.19.0",
    "jsonwebtoken": "^9.0.2",
    "passport": "^0.7.0",
    "passport-google-oauth20": "^2.0.0",
    "ws": "^8.17.0",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "@types/bcrypt": "^5.0.2",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jest": "^29.5.12",
    "@types/jsonwebtoken": "^9.0.6",
    "@types/passport": "^1.0.16",
    "@types/passport-google-oauth20": "^2.0.14",
    "@types/supertest": "^6.0.2",
    "@types/ws": "^8.5.10",
    "jest": "^29.7.0",
    "prisma": "^5.14.0",
    "supertest": "^7.0.0",
    "ts-jest": "^29.1.4",
    "tsx": "^4.11.0",
    "typescript": "^5.4.0"
  }
}
```

Create `apps/backend/tsconfig.json`:
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "module": "CommonJS",
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src"]
}
```

Create `apps/backend/jest.config.ts`:
```ts
export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleNameMapper: {
    '^@metaspace/shared$': '<rootDir>/../../packages/shared/src/index.ts'
  }
}
```

- [ ] **Step 4: Scaffold apps/frontend**

Create `apps/frontend/package.json`:
```json
{
  "name": "@metaspace/frontend",
  "version": "0.0.1",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "@metaspace/shared": "*",
    "@tanstack/react-query": "^5.40.0",
    "axios": "^1.7.0",
    "framer-motion": "^11.2.0",
    "next": "^14.2.0",
    "pixi.js": "^8.1.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-hot-toast": "^2.4.1",
    "zustand": "^4.5.0",
    "@dicebear/core": "^9.0.0",
    "@dicebear/collection": "^9.0.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.4",
    "typescript": "^5.4.0"
  }
}
```

- [ ] **Step 5: Install all dependencies and verify workspaces**

```bash
npm install
```

Expected: All packages install, symlinks created in `node_modules/@metaspace/`.

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "chore: init turborepo monorepo with backend, frontend, shared packages"
```

---

## Task 2: packages/shared — schemas, types, constants

**Files:**
- Create: `packages/shared/src/constants.ts`
- Create: `packages/shared/src/schemas/auth.ts`
- Create: `packages/shared/src/schemas/spaces.ts`
- Create: `packages/shared/src/index.ts`

- [ ] **Step 1: Write constants**

Create `packages/shared/src/constants.ts`:
```ts
export const TILE_SIZE = 32 // pixels per tile in game view
export const BUILDER_TILE_SIZE = 16 // pixels per tile in builder
export const MAX_SPACE_WIDTH = 80 // tiles
export const MAX_SPACE_HEIGHT = 60 // tiles
export const DEFAULT_SPACE_WIDTH = 40
export const DEFAULT_SPACE_HEIGHT = 30
export const WS_RECONNECT_MAX_ATTEMPTS = 5
export const LERP_FACTOR = 0.2

export const ELEMENT_TYPES = [
  'wall',
  'floor',
  'desk',
  'chair',
  'plant',
  'door',
  'window',
] as const

export type ElementType = typeof ELEMENT_TYPES[number]
```

- [ ] **Step 2: Write auth schemas**

Create `packages/shared/src/schemas/auth.ts`:
```ts
import { z } from 'zod'

export const RegisterInputSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(8),
})

export const LoginInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  username: z.string(),
  avatarSeed: z.string(),
  createdAt: z.string().datetime(),
})

export const AuthResponseSchema = z.object({
  token: z.string(),
  user: UserSchema,
})

export type RegisterInput = z.infer<typeof RegisterInputSchema>
export type LoginInput = z.infer<typeof LoginInputSchema>
export type User = z.infer<typeof UserSchema>
export type AuthResponse = z.infer<typeof AuthResponseSchema>
```

- [ ] **Step 3: Write spaces schemas**

Create `packages/shared/src/schemas/spaces.ts`:
```ts
import { z } from 'zod'
import { ELEMENT_TYPES, MAX_SPACE_HEIGHT, MAX_SPACE_WIDTH } from '../constants'

export const CreateSpaceInputSchema = z.object({
  name: z.string().min(1).max(50),
  width: z.number().int().min(10).max(MAX_SPACE_WIDTH).default(40),
  height: z.number().int().min(10).max(MAX_SPACE_HEIGHT).default(30),
})

export const MapElementInputSchema = z.object({
  type: z.enum(ELEMENT_TYPES),
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  width: z.number().int().min(1).default(1),
  height: z.number().int().min(1).default(1),
  metadata: z.record(z.unknown()).optional(),
})

export const MapElementSchema = MapElementInputSchema.extend({
  id: z.string(),
  spaceId: z.string(),
})

export const SpaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  ownerId: z.string(),
  width: z.number(),
  height: z.number(),
  thumbnail: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const SpaceWithElementsSchema = SpaceSchema.extend({
  elements: z.array(MapElementSchema),
})

export const SaveElementsInputSchema = z.object({
  elements: z.array(MapElementInputSchema),
})

export type CreateSpaceInput = z.infer<typeof CreateSpaceInputSchema>
export type MapElementInput = z.infer<typeof MapElementInputSchema>
export type MapElement = z.infer<typeof MapElementSchema>
export type Space = z.infer<typeof SpaceSchema>
export type SpaceWithElements = z.infer<typeof SpaceWithElementsSchema>
export type SaveElementsInput = z.infer<typeof SaveElementsInputSchema>
```

- [ ] **Step 4: Write WS event schemas**

Create `packages/shared/src/schemas/ws.ts`:
```ts
import { z } from 'zod'
import { MapElementSchema } from './spaces'

export const PlayerSchema = z.object({
  userId: z.string(),
  username: z.string(),
  avatarSeed: z.string(),
  x: z.number(),
  y: z.number(),
  direction: z.enum(['up', 'down', 'left', 'right']).default('down'),
})

// Client → Server
export const WsJoinSchema = z.object({ type: z.literal('JOIN'), spaceId: z.string(), token: z.string() })
export const WsMoveSchema = z.object({ type: z.literal('MOVE'), x: z.number(), y: z.number(), direction: z.enum(['up', 'down', 'left', 'right']) })
export const WsStopSchema = z.object({ type: z.literal('STOP') })
export const WsLeaveSchema = z.object({ type: z.literal('LEAVE') })
export const ClientMessageSchema = z.discriminatedUnion('type', [WsJoinSchema, WsMoveSchema, WsStopSchema, WsLeaveSchema])

// Server → Client
export const WsRoomStateSchema = z.object({ type: z.literal('ROOM_STATE'), players: z.array(PlayerSchema), elements: z.array(MapElementSchema) })
export const WsPlayerJoinedSchema = z.object({ type: z.literal('PLAYER_JOINED'), player: PlayerSchema })
export const WsPlayerMovedSchema = z.object({ type: z.literal('PLAYER_MOVED'), userId: z.string(), x: z.number(), y: z.number(), direction: z.enum(['up', 'down', 'left', 'right']) })
export const WsPlayerStoppedSchema = z.object({ type: z.literal('PLAYER_STOPPED'), userId: z.string() })
export const WsPlayerLeftSchema = z.object({ type: z.literal('PLAYER_LEFT'), userId: z.string() })
export const WsErrorSchema = z.object({ type: z.literal('ERROR'), code: z.string(), message: z.string() })
export const ServerMessageSchema = z.discriminatedUnion('type', [WsRoomStateSchema, WsPlayerJoinedSchema, WsPlayerMovedSchema, WsPlayerStoppedSchema, WsPlayerLeftSchema, WsErrorSchema])

export type Player = z.infer<typeof PlayerSchema>
export type ClientMessage = z.infer<typeof ClientMessageSchema>
export type ServerMessage = z.infer<typeof ServerMessageSchema>
export type WsRoomState = z.infer<typeof WsRoomStateSchema>
```

- [ ] **Step 5: Write barrel export**

Create `packages/shared/src/index.ts`:
```ts
export * from './constants'
export * from './schemas/auth'
export * from './schemas/spaces'
export * from './schemas/ws'
```

- [ ] **Step 6: Build shared package**

```bash
cd packages/shared && npm run build
```

Expected: `dist/` directory created with `.js` and `.d.ts` files. No TypeScript errors.

- [ ] **Step 7: Commit**

```bash
git add packages/shared
git commit -m "feat(shared): add Zod schemas, types, and constants"
```

---

## Task 3: Prisma schema + database setup

**Files:**
- Create: `apps/backend/prisma/schema.prisma`
- Create: `apps/backend/.env` (not committed)
- Create: `apps/backend/.env.example`

- [ ] **Step 1: Create .env.example**

Create `apps/backend/.env.example`:
```
DATABASE_URL="postgresql://postgres:password@localhost:5432/metaspace"
JWT_SECRET="change-me-to-a-random-32-char-string"
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
GOOGLE_CALLBACK_URL="http://localhost:4000/api/auth/google/callback"
CLIENT_URL="http://localhost:3000"
PORT=4000
```

Copy to `.env` and fill in your local PostgreSQL credentials.

- [ ] **Step 2: Write Prisma schema**

Create `apps/backend/prisma/schema.prisma`:
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  username     String   @unique
  passwordHash String?
  googleId     String?  @unique
  avatarSeed   String   @default(cuid())
  createdAt    DateTime @default(now())

  spaces      Space[]       @relation("owner")
  memberships SpaceMember[]
}

model Space {
  id        String   @id @default(cuid())
  name      String
  slug      String   @unique
  ownerId   String
  owner     User     @relation("owner", fields: [ownerId], references: [id])
  width     Int      @default(40)
  height    Int      @default(30)
  thumbnail String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  elements MapElement[]
  members  SpaceMember[]
}

model MapElement {
  id       String  @id @default(cuid())
  spaceId  String
  space    Space   @relation(fields: [spaceId], references: [id], onDelete: Cascade)
  type     String
  x        Int
  y        Int
  width    Int     @default(1)
  height   Int     @default(1)
  metadata Json?
}

model SpaceMember {
  userId   String
  spaceId  String
  role     Role     @default(MEMBER)
  joinedAt DateTime @default(now())

  user  User  @relation(fields: [userId], references: [id])
  space Space @relation(fields: [spaceId], references: [id])

  @@id([userId, spaceId])
}

enum Role {
  OWNER
  MEMBER
}
```

- [ ] **Step 3: Run migration**

```bash
cd apps/backend
npx prisma migrate dev --name init
```

Expected: Migration file created in `prisma/migrations/`, tables created in DB.

- [ ] **Step 4: Generate Prisma client**

```bash
npx prisma generate
```

Expected: `@prisma/client` types generated. No errors.

- [ ] **Step 5: Commit**

```bash
git add apps/backend/prisma apps/backend/.env.example apps/backend/jest.config.ts
git commit -m "feat(backend): add Prisma schema and initial migration"
```

---

## Task 4: Backend config + Express app scaffold

**Files:**
- Create: `apps/backend/src/config.ts`
- Create: `apps/backend/src/app.ts`
- Create: `apps/backend/src/index.ts`

- [ ] **Step 1: Write config**

Create `apps/backend/src/config.ts`:
```ts
import { z } from 'zod'

const EnvSchema = z.object({
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string().min(16),
  GOOGLE_CLIENT_ID: z.string(),
  GOOGLE_CLIENT_SECRET: z.string(),
  GOOGLE_CALLBACK_URL: z.string().url(),
  CLIENT_URL: z.string().url(),
  PORT: z.coerce.number().default(4000),
})

const parsed = EnvSchema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid env vars:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}

export const config = parsed.data
```

- [ ] **Step 2: Write Express app**

Create `apps/backend/src/app.ts`:
```ts
import express from 'express'
import cors from 'cors'
import { config } from './config'
import { authRouter } from './routes/auth'
import { spacesRouter } from './routes/spaces'

export function createApp() {
  const app = express()

  app.use(cors({ origin: config.CLIENT_URL, credentials: true }))
  app.use(express.json())

  app.get('/health', (_req, res) => res.json({ ok: true }))
  app.use('/api/auth', authRouter)
  app.use('/api/spaces', spacesRouter)

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  })

  return app
}
```

- [ ] **Step 3: Write entry point**

Create `apps/backend/src/index.ts`:
```ts
import 'dotenv/config'
import http from 'http'
import { createApp } from './app'
import { config } from './config'

const app = createApp()
const server = http.createServer(app)

server.listen(config.PORT, () => {
  console.log(`Backend running on http://localhost:${config.PORT}`)
})
```

Add `dotenv` to backend deps:
```bash
cd apps/backend && npm install dotenv
```

- [ ] **Step 4: Verify server starts**

```bash
cd apps/backend && npm run dev
```

Expected: `Backend running on http://localhost:4000`. `curl http://localhost:4000/health` returns `{"ok":true}`.

- [ ] **Step 5: Commit**

```bash
git add apps/backend/src
git commit -m "feat(backend): add Express app scaffold with health check"
```

---

## Task 5: JWT auth middleware + auth service

**Files:**
- Create: `apps/backend/src/middleware/auth.ts`
- Create: `apps/backend/src/services/auth.service.ts`

- [ ] **Step 1: Write JWT middleware**

Create `apps/backend/src/middleware/auth.ts`:
```ts
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export interface AuthRequest extends Request {
  userId?: string
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing token' })
  }
  const token = header.slice(7)
  try {
    const payload = jwt.verify(token, config.JWT_SECRET) as { userId: string }
    req.userId = payload.userId
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid token' })
  }
}
```

- [ ] **Step 2: Write auth service**

Create `apps/backend/src/services/auth.service.ts`:
```ts
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import { RegisterInput, LoginInput, AuthResponse } from '@metaspace/shared'
import { config } from '../config'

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
```

- [ ] **Step 3: Commit**

```bash
git add apps/backend/src/middleware apps/backend/src/services/auth.service.ts
git commit -m "feat(backend): add JWT middleware and auth service"
```

---

## Task 6: Auth routes + controller + tests

**Files:**
- Create: `apps/backend/src/controllers/auth.controller.ts`
- Create: `apps/backend/src/routes/auth.ts`
- Create: `apps/backend/src/__tests__/helpers.ts`
- Create: `apps/backend/src/__tests__/auth.test.ts`

- [ ] **Step 1: Write failing tests**

Create `apps/backend/src/__tests__/helpers.ts`:
```ts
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
```

Create `apps/backend/src/__tests__/auth.test.ts`:
```ts
import request from 'supertest'
import { createApp } from '../app'
import { cleanDb, prisma } from './helpers'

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
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd apps/backend && npm test -- --testPathPattern=auth
```

Expected: FAIL — routes not yet defined.

- [ ] **Step 3: Write auth controller**

Create `apps/backend/src/controllers/auth.controller.ts`:
```ts
import { Request, Response } from 'express'
import { RegisterInputSchema, LoginInputSchema } from '@metaspace/shared'
import * as authService from '../services/auth.service'
import { AuthRequest } from '../middleware/auth'

export async function register(req: Request, res: Response) {
  const parsed = RegisterInputSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() })
  try {
    const result = await authService.register(parsed.data)
    res.status(201).json(result)
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message })
  }
}

export async function login(req: Request, res: Response) {
  const parsed = LoginInputSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() })
  try {
    const result = await authService.login(parsed.data)
    res.status(200).json(result)
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message })
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  try {
    const user = await authService.getMe(req.userId!)
    res.json(user)
  } catch {
    res.status(404).json({ error: 'User not found' })
  }
}
```

- [ ] **Step 4: Write auth routes**

Create `apps/backend/src/routes/auth.ts`:
```ts
import { Router } from 'express'
import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { config } from '../config'
import { requireAuth } from '../middleware/auth'
import * as authController from '../controllers/auth.controller'
import { findOrCreateGoogleUser } from '../services/auth.service'

passport.use(new GoogleStrategy(
  {
    clientID: config.GOOGLE_CLIENT_ID,
    clientSecret: config.GOOGLE_CLIENT_SECRET,
    callbackURL: config.GOOGLE_CALLBACK_URL,
  },
  async (_accessToken, _refreshToken, profile, done) => {
    try {
      const result = await findOrCreateGoogleUser(profile)
      done(null, result)
    } catch (err) {
      done(err)
    }
  }
))

export const authRouter = Router()

authRouter.post('/register', authController.register)
authRouter.post('/login', authController.login)
authRouter.get('/me', requireAuth, authController.getMe)

authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }))

authRouter.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${config.CLIENT_URL}/login?error=oauth` }),
  (req, res) => {
    const result = req.user as { token: string }
    res.redirect(`${config.CLIENT_URL}/auth/callback?token=${result.token}`)
  }
)
```

Add passport init to `apps/backend/src/app.ts` (after `app.use(express.json())`):
```ts
import passport from 'passport'
// add this line after express.json():
app.use(passport.initialize())
```

- [ ] **Step 5: Run tests — verify they pass**

```bash
cd apps/backend && npm test -- --testPathPattern=auth
```

Expected: All 6 auth tests PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/backend/src
git commit -m "feat(backend): add auth routes, controller, service with tests"
```

---

## Task 7: Spaces service + routes + tests

**Files:**
- Create: `apps/backend/src/services/spaces.service.ts`
- Create: `apps/backend/src/controllers/spaces.controller.ts`
- Create: `apps/backend/src/routes/spaces.ts`
- Create: `apps/backend/src/__tests__/spaces.test.ts`

- [ ] **Step 1: Write failing tests**

Create `apps/backend/src/__tests__/spaces.test.ts`:
```ts
import request from 'supertest'
import { createApp } from '../app'
import { cleanDb, prisma, makeToken } from './helpers'
import { PrismaClient } from '@prisma/client'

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
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd apps/backend && npm test -- --testPathPattern=spaces
```

Expected: FAIL.

- [ ] **Step 3: Write spaces service**

Create `apps/backend/src/services/spaces.service.ts`:
```ts
import { PrismaClient } from '@prisma/client'
import { CreateSpaceInput, MapElementInput } from '@metaspace/shared'

const prisma = new PrismaClient()

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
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
  const space = await prisma.space.findUniqueOrThrow({ where: { id } })
  if (space.ownerId !== userId) throw Object.assign(new Error('Forbidden'), { status: 403 })
  await prisma.space.delete({ where: { id } })
}

export async function saveElements(spaceId: string, userId: string, elements: MapElementInput[]) {
  const space = await prisma.space.findUniqueOrThrow({ where: { id: spaceId } })
  if (space.ownerId !== userId) throw Object.assign(new Error('Forbidden'), { status: 403 })
  await prisma.mapElement.deleteMany({ where: { spaceId } })
  await prisma.mapElement.createMany({
    data: elements.map(e => ({ ...e, spaceId, metadata: e.metadata ?? undefined })),
  })
  return prisma.mapElement.findMany({ where: { spaceId } })
}

export async function getElements(spaceId: string) {
  return prisma.mapElement.findMany({ where: { spaceId } })
}
```

- [ ] **Step 4: Write spaces controller**

Create `apps/backend/src/controllers/spaces.controller.ts`:
```ts
import { Response } from 'express'
import { CreateSpaceInputSchema, SaveElementsInputSchema } from '@metaspace/shared'
import * as spacesService from '../services/spaces.service'
import { AuthRequest } from '../middleware/auth'

export async function createSpace(req: AuthRequest, res: Response) {
  const parsed = CreateSpaceInputSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() })
  try {
    const space = await spacesService.createSpace(req.userId!, parsed.data)
    res.status(201).json(space)
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message })
  }
}

export async function listSpaces(req: AuthRequest, res: Response) {
  const spaces = await spacesService.listSpaces(req.userId!)
  res.json(spaces)
}

export async function getSpaceBySlug(req: AuthRequest, res: Response) {
  const space = await spacesService.getSpaceBySlug(req.params.slug)
  if (!space) return res.status(404).json({ error: 'Space not found' })
  res.json(space)
}

export async function deleteSpace(req: AuthRequest, res: Response) {
  try {
    await spacesService.deleteSpace(req.params.id, req.userId!)
    res.status(204).send()
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message })
  }
}

export async function saveElements(req: AuthRequest, res: Response) {
  const parsed = SaveElementsInputSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() })
  try {
    const elements = await spacesService.saveElements(req.params.id, req.userId!, parsed.data.elements)
    res.json(elements)
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message })
  }
}

export async function getElements(req: AuthRequest, res: Response) {
  const elements = await spacesService.getElements(req.params.id)
  res.json(elements)
}
```

- [ ] **Step 5: Write spaces routes**

Create `apps/backend/src/routes/spaces.ts`:
```ts
import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import * as spacesController from '../controllers/spaces.controller'

export const spacesRouter = Router()

spacesRouter.use(requireAuth)

spacesRouter.get('/', spacesController.listSpaces)
spacesRouter.post('/', spacesController.createSpace)
spacesRouter.get('/:slug', spacesController.getSpaceBySlug)
spacesRouter.delete('/:id', spacesController.deleteSpace)
spacesRouter.get('/:id/elements', spacesController.getElements)
spacesRouter.put('/:id/elements', spacesController.saveElements)
```

- [ ] **Step 6: Run tests — verify they pass**

```bash
cd apps/backend && npm test
```

Expected: All tests PASS (auth + spaces).

- [ ] **Step 7: Commit**

```bash
git add apps/backend/src
git commit -m "feat(backend): add spaces CRUD and elements API with tests"
```

---

## Task 8: Next.js frontend scaffold

**Files:**
- Create: `apps/frontend/next.config.ts`
- Create: `apps/frontend/tailwind.config.ts`
- Create: `apps/frontend/postcss.config.js`
- Create: `apps/frontend/tsconfig.json`
- Create: `apps/frontend/src/app/layout.tsx`
- Create: `apps/frontend/src/lib/providers.tsx`

- [ ] **Step 1: Bootstrap Next.js**

```bash
cd apps/frontend
npx create-next-app@latest . --typescript --tailwind --app --src-dir --no-eslint --import-alias "@/*"
```

When prompted, accept defaults. This overwrites `package.json` — re-merge the dependencies from Task 1 Step 4 afterward:
```bash
npm install @tanstack/react-query@^5.40.0 axios zustand framer-motion react-hot-toast pixi.js @dicebear/core @dicebear/collection @metaspace/shared
```

- [ ] **Step 2: Configure Next.js proxy to backend**

Edit `apps/frontend/next.config.ts`:
```ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
```

- [ ] **Step 3: Write providers**

Create `apps/frontend/src/lib/providers.tsx`:
```tsx
'use client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { useState } from 'react'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: 1 } }
  }))

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
    </QueryClientProvider>
  )
}
```

- [ ] **Step 4: Write root layout**

Edit `apps/frontend/src/app/layout.tsx`:
```tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Providers } from '@/lib/providers'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Metaspace — Virtual Offices',
  description: 'Build and explore virtual spaces with your team',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

- [ ] **Step 5: Create .env.local**

Create `apps/frontend/.env.local` (not committed):
```
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=ws://localhost:4000
```

- [ ] **Step 6: Verify frontend starts**

```bash
cd apps/frontend && npm run dev
```

Expected: Next.js dev server on http://localhost:3000. No build errors.

- [ ] **Step 7: Commit**

```bash
git add apps/frontend/src apps/frontend/next.config.ts apps/frontend/.env.local.example
git commit -m "feat(frontend): scaffold Next.js app with Tailwind, React Query, providers"
```

---

## Task 9: API client + auth store

**Files:**
- Create: `apps/frontend/src/lib/api/client.ts`
- Create: `apps/frontend/src/features/auth/store/authStore.ts`

- [ ] **Step 1: Write Axios API client**

Create `apps/frontend/src/lib/api/client.ts`:
```ts
import axios from 'axios'

export const apiClient = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT on every request
apiClient.interceptors.request.use(config => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Auto-logout on 401
apiClient.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('auth_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)
```

- [ ] **Step 2: Write auth store**

Create `apps/frontend/src/features/auth/store/authStore.ts`:
```ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User } from '@metaspace/shared'

interface AuthState {
  token: string | null
  user: User | null
  setAuth: (token: string, user: User) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => {
        set({ token: null, user: null })
        localStorage.removeItem('auth_token')
        window.location.href = '/login'
      },
    }),
    {
      name: 'auth-storage',
      onRehydrateStorage: () => (state) => {
        if (state?.token) localStorage.setItem('auth_token', state.token)
      },
    }
  )
)
```

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/lib apps/frontend/src/features/auth/store
git commit -m "feat(frontend): add API client with JWT interceptor and auth store"
```

---

## Task 10: Auth hooks + auth pages (Login / Signup)

**Files:**
- Create: `apps/frontend/src/features/auth/hooks/useAuth.ts`
- Create: `apps/frontend/src/features/auth/components/LoginForm.tsx`
- Create: `apps/frontend/src/features/auth/components/SignupForm.tsx`
- Create: `apps/frontend/src/features/auth/components/GoogleButton.tsx`
- Create: `apps/frontend/src/app/(auth)/layout.tsx`
- Create: `apps/frontend/src/app/(auth)/login/page.tsx`
- Create: `apps/frontend/src/app/(auth)/signup/page.tsx`
- Create: `apps/frontend/src/app/(auth)/callback/page.tsx`
- Create: `apps/frontend/src/components/ui/Button.tsx`
- Create: `apps/frontend/src/components/ui/Input.tsx`

- [ ] **Step 1: Write shared UI primitives**

Create `apps/frontend/src/components/ui/Button.tsx`:
```tsx
import { ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, className, children, disabled, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center font-medium rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'
    const variants = {
      primary: 'bg-violet-600 text-white hover:bg-violet-700 focus:ring-violet-500',
      secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200 focus:ring-gray-400',
      ghost: 'text-gray-600 hover:bg-gray-100 focus:ring-gray-400',
      danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
    }
    const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' }

    return (
      <button ref={ref} disabled={disabled || loading} className={cn(base, variants[variant], sizes[size], className)} {...props}>
        {loading ? <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : null}
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'
```

Create `apps/frontend/src/components/ui/Input.tsx`:
```tsx
import { InputHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, ...props }, ref) => (
    <div className="w-full">
      {label && <label className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>}
      <input
        ref={ref}
        className={cn(
          'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 transition focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500',
          error && 'border-red-500 focus:border-red-500 focus:ring-red-500',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
)
Input.displayName = 'Input'
```

Create `apps/frontend/src/lib/utils.ts`:
```ts
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

```bash
cd apps/frontend && npm install clsx tailwind-merge
```

- [ ] **Step 2: Write auth hooks**

Create `apps/frontend/src/features/auth/hooks/useAuth.ts`:
```ts
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { apiClient } from '@/lib/api/client'
import { useAuthStore } from '../store/authStore'
import { AuthResponse, RegisterInput, LoginInput } from '@metaspace/shared'

export function useLogin() {
  const { setAuth } = useAuthStore()
  const router = useRouter()
  return useMutation({
    mutationFn: (input: LoginInput) =>
      apiClient.post<AuthResponse>('/auth/login', input).then(r => r.data),
    onSuccess: ({ token, user }) => {
      localStorage.setItem('auth_token', token)
      setAuth(token, user)
      router.push('/dashboard')
    },
    onError: () => toast.error('Invalid email or password'),
  })
}

export function useRegister() {
  const { setAuth } = useAuthStore()
  const router = useRouter()
  return useMutation({
    mutationFn: (input: RegisterInput) =>
      apiClient.post<AuthResponse>('/auth/register', input).then(r => r.data),
    onSuccess: ({ token, user }) => {
      localStorage.setItem('auth_token', token)
      setAuth(token, user)
      router.push('/dashboard')
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Registration failed'),
  })
}
```

- [ ] **Step 3: Write GoogleButton**

Create `apps/frontend/src/features/auth/components/GoogleButton.tsx`:
```tsx
import { Button } from '@/components/ui/Button'

export function GoogleButton() {
  return (
    <Button
      variant="secondary"
      className="w-full gap-2"
      onClick={() => { window.location.href = `${process.env.NEXT_PUBLIC_API_URL}/api/auth/google` }}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
      Continue with Google
    </Button>
  )
}
```

- [ ] **Step 4: Write LoginForm**

Create `apps/frontend/src/features/auth/components/LoginForm.tsx`:
```tsx
'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { GoogleButton } from './GoogleButton'
import { useLogin } from '../hooks/useAuth'

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { mutate: login, isPending } = useLogin()

  return (
    <form onSubmit={e => { e.preventDefault(); login({ email, password }) }} className="space-y-4">
      <GoogleButton />
      <div className="relative flex items-center gap-3">
        <div className="h-px flex-1 bg-gray-200" />
        <span className="text-xs text-gray-400">or</span>
        <div className="h-px flex-1 bg-gray-200" />
      </div>
      <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
      <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
      <Button type="submit" className="w-full" loading={isPending}>Sign in</Button>
      <p className="text-center text-sm text-gray-500">
        No account?{' '}
        <Link href="/signup" className="text-violet-600 hover:underline">Sign up</Link>
      </p>
    </form>
  )
}
```

- [ ] **Step 5: Write SignupForm**

Create `apps/frontend/src/features/auth/components/SignupForm.tsx`:
```tsx
'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { GoogleButton } from './GoogleButton'
import { useRegister } from '../hooks/useAuth'

export function SignupForm() {
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const { mutate: register, isPending } = useRegister()

  return (
    <form onSubmit={e => { e.preventDefault(); register({ email, username, password }) }} className="space-y-4">
      <GoogleButton />
      <div className="relative flex items-center gap-3">
        <div className="h-px flex-1 bg-gray-200" />
        <span className="text-xs text-gray-400">or</span>
        <div className="h-px flex-1 bg-gray-200" />
      </div>
      <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
      <Input label="Username" value={username} onChange={e => setUsername(e.target.value)} placeholder="yourname" required />
      <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 8 characters" required />
      <Button type="submit" className="w-full" loading={isPending}>Create account</Button>
      <p className="text-center text-sm text-gray-500">
        Have an account?{' '}
        <Link href="/login" className="text-violet-600 hover:underline">Sign in</Link>
      </p>
    </form>
  )
}
```

- [ ] **Step 6: Write auth pages**

Create `apps/frontend/src/app/(auth)/layout.tsx`:
```tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-200">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
            <span className="text-lg font-bold text-white">M</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Metaspace</h1>
        </div>
        {children}
      </div>
    </div>
  )
}
```

Create `apps/frontend/src/app/(auth)/login/page.tsx`:
```tsx
import { LoginForm } from '@/features/auth/components/LoginForm'

export default function LoginPage() {
  return (
    <>
      <h2 className="mb-6 text-xl font-semibold text-gray-900">Welcome back</h2>
      <LoginForm />
    </>
  )
}
```

Create `apps/frontend/src/app/(auth)/signup/page.tsx`:
```tsx
import { SignupForm } from '@/features/auth/components/SignupForm'

export default function SignupPage() {
  return (
    <>
      <h2 className="mb-6 text-xl font-semibold text-gray-900">Create your account</h2>
      <SignupForm />
    </>
  )
}
```

Create `apps/frontend/src/app/(auth)/callback/page.tsx` (handles Google OAuth redirect):
```tsx
'use client'
import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/features/auth/store/authStore'
import { apiClient } from '@/lib/api/client'

export default function AuthCallbackPage() {
  const router = useRouter()
  const params = useSearchParams()
  const { setAuth } = useAuthStore()

  useEffect(() => {
    const token = params.get('token')
    if (!token) { router.push('/login?error=oauth'); return }
    localStorage.setItem('auth_token', token)
    apiClient.get('/auth/me').then(res => {
      setAuth(token, res.data)
      router.push('/dashboard')
    }).catch(() => router.push('/login?error=oauth'))
  }, [])

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-600 border-t-transparent" />
    </div>
  )
}
```

- [ ] **Step 7: Commit**

```bash
git add apps/frontend/src
git commit -m "feat(frontend): add auth pages, login/signup forms, Google OAuth flow"
```

---

## Task 11: App layout (auth guard) + dashboard

**Files:**
- Create: `apps/frontend/src/app/(app)/layout.tsx`
- Create: `apps/frontend/src/features/spaces/queries/spaces.queries.ts`
- Create: `apps/frontend/src/features/spaces/hooks/useSpaces.ts`
- Create: `apps/frontend/src/features/spaces/hooks/useCreateSpace.ts`
- Create: `apps/frontend/src/features/spaces/hooks/useDeleteSpace.ts`
- Create: `apps/frontend/src/features/spaces/components/SpaceCard.tsx`
- Create: `apps/frontend/src/features/spaces/components/SpaceGrid.tsx`
- Create: `apps/frontend/src/features/spaces/components/EmptyState.tsx`
- Create: `apps/frontend/src/features/spaces/components/SpaceSkeleton.tsx`
- Create: `apps/frontend/src/features/spaces/components/CreateSpaceModal.tsx`
- Create: `apps/frontend/src/features/spaces/components/DeleteConfirmModal.tsx`
- Create: `apps/frontend/src/components/ui/Modal.tsx`
- Create: `apps/frontend/src/components/ui/Skeleton.tsx`
- Create: `apps/frontend/src/app/(app)/layout.tsx`
- Create: `apps/frontend/src/app/(app)/dashboard/page.tsx`

- [ ] **Step 1: Write auth guard layout**

Create `apps/frontend/src/app/(app)/layout.tsx`:
```tsx
'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/features/auth/store/authStore'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const token = useAuthStore(s => s.token)

  useEffect(() => {
    if (!token) router.replace('/login')
  }, [token])

  if (!token) return null
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}

function Sidebar() {
  const { user, logout } = useAuthStore()
  return (
    <aside className="flex w-14 flex-col items-center border-r border-gray-200 bg-white py-4 gap-6">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
        <span className="text-sm font-bold text-white">M</span>
      </div>
      <nav className="flex flex-1 flex-col items-center gap-2">
        <a href="/dashboard" className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors" title="Spaces">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" /></svg>
        </a>
      </nav>
      <button onClick={logout} className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-violet-700 text-sm font-semibold hover:bg-violet-200 transition-colors" title={user?.username}>
        {user?.username?.[0]?.toUpperCase() ?? '?'}
      </button>
    </aside>
  )
}
```

- [ ] **Step 2: Write spaces queries**

Create `apps/frontend/src/features/spaces/queries/spaces.queries.ts`:
```ts
import { apiClient } from '@/lib/api/client'
import { Space } from '@metaspace/shared'

export const spacesQueries = {
  list: () => ({
    queryKey: ['spaces'],
    queryFn: () => apiClient.get<Space[]>('/spaces').then(r => r.data),
  }),
}
```

- [ ] **Step 3: Write spaces hooks**

Create `apps/frontend/src/features/spaces/hooks/useSpaces.ts`:
```ts
import { useQuery } from '@tanstack/react-query'
import { spacesQueries } from '../queries/spaces.queries'

export function useSpaces() {
  return useQuery(spacesQueries.list())
}
```

Create `apps/frontend/src/features/spaces/hooks/useCreateSpace.ts`:
```ts
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { apiClient } from '@/lib/api/client'
import { CreateSpaceInput, Space } from '@metaspace/shared'

export function useCreateSpace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateSpaceInput) =>
      apiClient.post<Space>('/spaces', input).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spaces'] })
      toast.success('Space created!')
    },
    onError: () => toast.error('Failed to create space'),
  })
}
```

Create `apps/frontend/src/features/spaces/hooks/useDeleteSpace.ts`:
```ts
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { apiClient } from '@/lib/api/client'

export function useDeleteSpace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/spaces/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spaces'] })
      toast.success('Space deleted')
    },
    onError: () => toast.error('Failed to delete space'),
  })
}
```

- [ ] **Step 4: Write UI primitives**

Create `apps/frontend/src/components/ui/Skeleton.tsx`:
```tsx
import { cn } from '@/lib/utils'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-gray-200', className)} />
}
```

Create `apps/frontend/src/components/ui/Modal.tsx`:
```tsx
'use client'
import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', duration: 0.25 }}
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{title}</h2>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
```

- [ ] **Step 5: Write SpaceCard + SpaceSkeleton**

Create `apps/frontend/src/features/spaces/components/SpaceSkeleton.tsx`:
```tsx
import { Skeleton } from '@/components/ui/Skeleton'

export function SpaceSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <Skeleton className="mb-3 h-28 w-full" />
      <Skeleton className="mb-2 h-4 w-3/4" />
      <Skeleton className="h-3 w-1/3" />
    </div>
  )
}
```

Create `apps/frontend/src/features/spaces/components/SpaceCard.tsx`:
```tsx
'use client'
import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Space } from '@metaspace/shared'
import { Button } from '@/components/ui/Button'
import { DeleteConfirmModal } from './DeleteConfirmModal'

interface SpaceCardProps {
  space: Space
}

export function SpaceCard({ space }: SpaceCardProps) {
  const [showDelete, setShowDelete] = useState(false)

  return (
    <>
      <motion.div
        whileHover={{ y: -2 }}
        className="group relative rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
      >
        {/* Thumbnail */}
        <div className="mb-3 h-28 w-full rounded-lg bg-gradient-to-br from-violet-100 to-purple-50 flex items-center justify-center overflow-hidden">
          {space.thumbnail
            ? <img src={space.thumbnail} alt={space.name} className="h-full w-full object-cover" />
            : <span className="text-3xl font-bold text-violet-300">{space.name[0]?.toUpperCase()}</span>
          }
        </div>

        <h3 className="mb-1 font-semibold text-gray-900 truncate">{space.name}</h3>
        <p className="text-xs text-gray-400">{space.width}×{space.height} tiles</p>

        {/* Hover actions */}
        <div className="absolute inset-x-4 bottom-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Link href={`/space/${space.slug}`} className="flex-1">
            <Button size="sm" className="w-full">Enter</Button>
          </Link>
          <Link href={`/builder/${space.id}`}>
            <Button size="sm" variant="secondary">Edit</Button>
          </Link>
          <Button size="sm" variant="ghost" onClick={() => setShowDelete(true)}>
            <svg className="h-4 w-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </Button>
        </div>
      </motion.div>

      <DeleteConfirmModal open={showDelete} onClose={() => setShowDelete(false)} space={space} />
    </>
  )
}
```

- [ ] **Step 6: Write DeleteConfirmModal + CreateSpaceModal**

Create `apps/frontend/src/features/spaces/components/DeleteConfirmModal.tsx`:
```tsx
'use client'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Space } from '@metaspace/shared'
import { useDeleteSpace } from '../hooks/useDeleteSpace'

interface Props { open: boolean; onClose: () => void; space: Space }

export function DeleteConfirmModal({ open, onClose, space }: Props) {
  const { mutate: deleteSpace, isPending } = useDeleteSpace()

  return (
    <Modal open={open} onClose={onClose} title="Delete space?">
      <p className="mb-6 text-sm text-gray-600">
        <strong>{space.name}</strong> will be permanently deleted. This cannot be undone.
      </p>
      <div className="flex gap-3 justify-end">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" loading={isPending} onClick={() => deleteSpace(space.id, { onSuccess: onClose })}>
          Delete
        </Button>
      </div>
    </Modal>
  )
}
```

Create `apps/frontend/src/features/spaces/components/CreateSpaceModal.tsx`:
```tsx
'use client'
import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useCreateSpace } from '../hooks/useCreateSpace'

interface Props { open: boolean; onClose: () => void }

export function CreateSpaceModal({ open, onClose }: Props) {
  const [name, setName] = useState('')
  const { mutate: createSpace, isPending } = useCreateSpace()

  return (
    <Modal open={open} onClose={onClose} title="Create a new space">
      <form onSubmit={e => { e.preventDefault(); createSpace({ name }, { onSuccess: () => { setName(''); onClose() } }) }} className="space-y-4">
        <Input label="Space name" value={name} onChange={e => setName(e.target.value)} placeholder="Team Office" required autoFocus />
        <div className="flex gap-3 justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isPending}>Create</Button>
        </div>
      </form>
    </Modal>
  )
}
```

- [ ] **Step 7: Write EmptyState + SpaceGrid**

Create `apps/frontend/src/features/spaces/components/EmptyState.tsx`:
```tsx
import { Button } from '@/components/ui/Button'

interface Props { onCreateClick: () => void }

export function EmptyState({ onCreateClick }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50">
        <svg className="h-8 w-8 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
      </div>
      <h3 className="mb-2 text-lg font-semibold text-gray-900">No spaces yet</h3>
      <p className="mb-6 text-sm text-gray-500">Create your first virtual space to get started.</p>
      <Button onClick={onCreateClick}>Create your first space</Button>
    </div>
  )
}
```

Create `apps/frontend/src/features/spaces/components/SpaceGrid.tsx`:
```tsx
'use client'
import { useState } from 'react'
import { useSpaces } from '../hooks/useSpaces'
import { SpaceCard } from './SpaceCard'
import { SpaceSkeleton } from './SpaceSkeleton'
import { EmptyState } from './EmptyState'
import { CreateSpaceModal } from './CreateSpaceModal'
import { Button } from '@/components/ui/Button'

export function SpaceGrid() {
  const { data: spaces, isLoading } = useSpaces()
  const [showCreate, setShowCreate] = useState(false)

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">My Spaces</h1>
        <Button onClick={() => setShowCreate(true)}>+ New Space</Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SpaceSkeleton key={i} />)}
        </div>
      ) : !spaces?.length ? (
        <EmptyState onCreateClick={() => setShowCreate(true)} />
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {spaces.map(space => <SpaceCard key={space.id} space={space} />)}
        </div>
      )}

      <CreateSpaceModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  )
}
```

- [ ] **Step 8: Write dashboard page**

Create `apps/frontend/src/app/(app)/dashboard/page.tsx`:
```tsx
import { SpaceGrid } from '@/features/spaces/components/SpaceGrid'

export default function DashboardPage() {
  return <SpaceGrid />
}
```

- [ ] **Step 9: Write landing page (marketing)**

Create `apps/frontend/src/app/(marketing)/page.tsx`:
```tsx
import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-violet-600 flex items-center justify-center">
            <span className="text-xs font-bold text-white">M</span>
          </div>
          <span className="font-semibold text-gray-900">Metaspace</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">Sign in</Link>
          <Link href="/signup" className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors">Get started</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-8 py-24 text-center max-w-3xl mx-auto">
        <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
          Your team's virtual office,{' '}
          <span className="text-violet-600">reimagined</span>
        </h1>
        <p className="text-xl text-gray-500 mb-10">
          Build custom 2D spaces, invite your team, and collaborate in real time — just like being in the same room.
        </p>
        <Link href="/signup" className="inline-block rounded-xl bg-violet-600 px-8 py-4 text-base font-semibold text-white hover:bg-violet-700 transition-colors shadow-lg shadow-violet-200">
          Get started free →
        </Link>
      </section>

      {/* Features */}
      <section className="px-8 py-16 max-w-5xl mx-auto">
        <div className="grid grid-cols-3 gap-8">
          {[
            { title: 'Build Your World', icon: '🏗️', desc: 'Drag-and-drop map editor with walls, desks, plants, and more. Design your perfect space.' },
            { title: 'Move Freely', icon: '🎮', desc: 'Navigate with keyboard controls. See teammates in real time as smooth, animated avatars.' },
            { title: 'Invite Your Team', icon: '👥', desc: 'Share your space URL. Anyone with an account can join instantly — no plugins required.' },
          ].map(f => (
            <div key={f.title} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="mb-3 text-3xl">{f.icon}</div>
              <h3 className="mb-2 font-semibold text-gray-900">{f.title}</h3>
              <p className="text-sm text-gray-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
```

- [ ] **Step 10: End-to-end smoke test**

Start both servers:
```bash
# Terminal 1
cd apps/backend && npm run dev

# Terminal 2
cd apps/frontend && npm run dev
```

1. Open http://localhost:3000 — landing page loads
2. Click "Get started" → signup page with Google button and email form
3. Register with email/password → redirected to `/dashboard`
4. Dashboard shows empty state
5. Click "Create your first space" → modal opens → create "My Office"
6. Space card appears in grid with hover actions
7. Click delete → confirm modal → space removed

- [ ] **Step 11: Commit**

```bash
git add apps/frontend/src
git commit -m "feat(frontend): add dashboard, space CRUD UI, auth pages, landing page"
```

---

## Self-Review

**Spec coverage check:**
- ✅ Turborepo monorepo (Task 1)
- ✅ Prisma schema — User, Space, MapElement, SpaceMember (Task 3)
- ✅ Auth: register, login, Google OAuth, /me (Tasks 5–6)
- ✅ Spaces CRUD + elements API (Task 7)
- ✅ JWT middleware (Task 5)
- ✅ Zod validation on all inputs via shared package (Tasks 2, 6, 7)
- ✅ React Query for server state (Task 11)
- ✅ Zustand auth store (Task 9)
- ✅ Axios API client with JWT interceptor + 401 auto-logout (Task 9)
- ✅ Dashboard: space grid, create modal, delete modal, empty state, skeletons (Task 11)
- ✅ Landing page (Task 11)
- ✅ Login/signup pages with Google OAuth button (Task 10)
- ✅ Auth guard layout (Task 11)
- ✅ Tests: auth (register, login, /me), spaces (create, list, delete, elements) (Tasks 6–7)

**Placeholder scan:** None found. All steps contain complete code.

**Type consistency:** `Space`, `User`, `AuthResponse`, `MapElement` types flow from `packages/shared` through backend services → controllers → frontend hooks. `CreateSpaceInput`, `RegisterInput`, `LoginInput` Zod schemas used in both backend validation and frontend types. No orphaned references.

**Out of scope for this plan** (covered in Plans 2–4):
- Builder (PixiJS map editor)
- WebSocket server + RoomManager
- Game view (live canvas, player movement)
- Polish (dark mode, Framer Motion page transitions, DiceBear avatars in canvas)

---

*Next plan: `2026-04-10-phase2-builder.md` — PixiJS map editor, space builder UI, element palette*
