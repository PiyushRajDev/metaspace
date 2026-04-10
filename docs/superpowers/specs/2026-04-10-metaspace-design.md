# Metaspace — Product Design Spec

**Date:** 2026-04-10  
**Status:** Approved  
**Scope:** Full-stack 2D metaverse platform (production-grade v1)

---

## 1. Product Overview

A production-grade 2D virtual space platform (Gather Town-style) where users create named spaces, place objects on a tile-based map using a visual builder, and navigate those spaces in real time alongside other users rendered as avatars on a shared canvas.

### Target user
Non-technical users who want virtual offices, event spaces, or game rooms. Must feel like a real SaaS product — clean UI, smooth UX, no rough edges.

---

## 2. Decisions Log

| Decision | Choice | Rationale |
|---|---|---|
| Project structure | Turborepo monorepo | Shared Zod schemas/types between frontend and backend eliminate contract drift |
| Rendering engine | PixiJS | WebGL batching handles 50+ moving players at 60fps without manual render loop tuning |
| Avatar style | DiceBear generated | Unique per user, no assets to manage, modern SaaS feel |
| Auth | Email/password + Google OAuth | Social login is table stakes for SaaS conversion |
| Design direction | Clean Light / Purple | High trust, professional, Notion/Figma energy with dark mode support |
| Dashboard layout | Sidebar nav + 3-column grid | Scales to many spaces, compact, app-like |
| Builder layout | Left palette + top toolbar + canvas | Figma convention, handles many element categories |
| Backend architecture | Monolithic Express (REST + WS) | Right scope for v1; extract WS service later if needed |

---

## 3. Monorepo Structure

```
metaspace/
├── apps/
│   ├── frontend/                   # Next.js 14 App Router
│   └── backend/                    # Express + ws server
├── packages/
│   └── shared/                     # Zod schemas, TS types, constants
├── turbo.json
├── package.json
└── .gitignore
```

### `packages/shared` exports
- All Zod schemas (auth, spaces, map elements, WS events)
- TypeScript types derived from schemas
- Constants (tile size, max space dimensions, element types)
- Nothing with side effects — pure types and validators

---

## 4. Tech Stack

### Backend (`apps/backend`)
- Node.js + TypeScript
- Express (REST API)
- `ws` library (WebSocket server, same process as Express)
- PostgreSQL + Prisma ORM
- JWT (access tokens, 7d expiry)
- Passport.js (Google OAuth 2.0 strategy)
- Zod (request validation via shared package)
- Jest + Supertest (TDD)
- bcrypt (password hashing)

### Frontend (`apps/frontend`)
- Next.js 14 (App Router, TypeScript)
- Tailwind CSS
- Zustand (client/UI state)
- TanStack Query v5 (server state)
- PixiJS v8 (canvas rendering)
- Framer Motion (page/component animations)
- DiceBear (`@dicebear/core` + `@dicebear/adventurer`) — avatar generation for UI only (dashboard, HUD); PixiJS canvas uses colored circles in v1
- Axios (HTTP client for API calls)
- Native WebSocket client (wrapped in abstraction class)

---

## 5. Database Schema

```prisma
model User {
  id            String   @id @default(cuid())
  email         String   @unique
  username      String   @unique
  passwordHash  String?              // null for OAuth-only users
  googleId      String?  @unique
  avatarSeed    String   @default(cuid())  // stable DiceBear seed
  createdAt     DateTime @default(now())

  spaces        Space[]       @relation("owner")
  memberships   SpaceMember[]
}

model Space {
  id          String   @id @default(cuid())
  name        String
  slug        String   @unique        // URL: /space/my-office
  ownerId     String
  owner       User     @relation("owner", fields: [ownerId], references: [id])
  width       Int      @default(40)   // tiles
  height      Int      @default(30)   // tiles
  thumbnail   String?                 // URL to generated preview image
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  elements    MapElement[]
  members     SpaceMember[]
}

model MapElement {
  id       String  @id @default(cuid())
  spaceId  String
  space    Space   @relation(fields: [spaceId], references: [id], onDelete: Cascade)
  type     String  // "wall" | "floor" | "desk" | "plant" | "door" | "window"
  x        Int     // tile coordinate (origin: top-left)
  y        Int
  width    Int     @default(1)
  height   Int     @default(1)
  metadata Json?   // e.g. { "color": "#334155", "passable": false }
}

model SpaceMember {
  userId   String
  spaceId  String
  role     Role     @default(MEMBER)
  joinedAt DateTime @default(now())

  user     User  @relation(fields: [userId], references: [id])
  space    Space @relation(fields: [spaceId], references: [id])

  @@id([userId, spaceId])
}

enum Role {
  OWNER
  MEMBER
}
```

**Notes:**
- Player positions are **not persisted** — ephemeral in `RoomManager` memory only
- `avatarSeed` is set once at signup, never changes
- `MapElement` stores individual tiles/objects (not compressed tilemaps) for simple querying
- `Space.slug` is auto-generated from name, must be unique

---

## 6. REST API

### Auth
```
POST   /api/auth/register          # email + password signup
POST   /api/auth/login             # returns JWT
POST   /api/auth/logout
GET    /api/auth/google            # OAuth redirect
GET    /api/auth/google/callback   # OAuth callback, returns JWT
GET    /api/auth/me                # current user (requires JWT)
```

### Spaces
```
GET    /api/spaces                 # list user's spaces
POST   /api/spaces                 # create space
GET    /api/spaces/:slug           # get space + elements
PATCH  /api/spaces/:id             # rename, resize
DELETE /api/spaces/:id             # delete (owner only)
```

### Map Elements (Builder)
```
PUT    /api/spaces/:id/elements    # full replace (save entire map)
GET    /api/spaces/:id/elements    # list all elements
```

All routes except auth are protected by JWT middleware. All request bodies validated by shared Zod schemas.

---

## 7. WebSocket Protocol

Connection: `ws://host:4000` (no auth in URL — token is sent in the `JOIN` message to avoid it appearing in server logs)

### Client → Server

```ts
{ type: "JOIN",  spaceId: string, token: string }
{ type: "MOVE",  x: number, y: number, direction: "up"|"down"|"left"|"right" }
{ type: "STOP" }
{ type: "LEAVE" }
```

### Server → Client

```ts
{ type: "ROOM_STATE",     players: Player[], elements: MapElement[] }  // on JOIN
{ type: "PLAYER_JOINED",  player: Player }
{ type: "PLAYER_MOVED",   userId: string, x: number, y: number, direction: string }
{ type: "PLAYER_STOPPED", userId: string }
{ type: "PLAYER_LEFT",    userId: string }
{ type: "ERROR",          code: string, message: string }
```

### Server-side flow

1. Client connects → sends `JOIN`
2. Server verifies JWT → loads space elements (Postgres, cached in RoomManager)
3. Server sends `ROOM_STATE` to new client
4. Server broadcasts `PLAYER_JOINED` to existing clients
5. Client sends `MOVE` → server validates (bounds, collision) → updates RoomManager → broadcasts `PLAYER_MOVED`
6. Client disconnects → server removes from RoomManager → broadcasts `PLAYER_LEFT`

**No Postgres writes during movement.** Positions are ephemeral.

### RoomManager (in-memory singleton)

```ts
class RoomManager {
  private rooms: Map<string, Room>

  getOrCreateRoom(spaceId: string): Room
  addPlayer(spaceId: string, player: Player, ws: WebSocket): void
  removePlayer(spaceId: string, userId: string): void
  movePlayer(spaceId: string, userId: string, x: number, y: number, direction: string): void
  broadcast(spaceId: string, message: WsMessage, excludeUserId?: string): void
  getPlayers(spaceId: string): Player[]
}
```

---

## 8. Frontend Architecture

### Routing

```
app/
├── (marketing)/
│   └── page.tsx                     # Landing page
├── (auth)/
│   ├── login/page.tsx
│   └── signup/page.tsx
├── (app)/
│   ├── layout.tsx                   # Auth guard — redirects to /login if no token
│   ├── dashboard/page.tsx           # Space list
│   ├── builder/[spaceId]/page.tsx   # Map editor
│   └── space/[slug]/page.tsx        # Live game view
└── layout.tsx                       # Root (fonts, providers, Toaster)
```

### Feature structure

```
features/
├── auth/
│   ├── components/   LoginForm, SignupForm, GoogleButton, AuthLayout
│   ├── hooks/        useAuth.ts, useCurrentUser.ts
│   └── store/        authStore.ts (Zustand: token, user, setToken, logout)
├── spaces/
│   ├── components/   SpaceCard, SpaceGrid, CreateSpaceModal, DeleteConfirmModal, EmptyState, SpaceSkeleton
│   ├── hooks/        useSpaces.ts, useCreateSpace.ts, useDeleteSpace.ts
│   └── queries/      spaces.queries.ts (React Query query/mutation factories)
├── builder/
│   ├── components/   BuilderCanvas, ElementPalette, BuilderToolbar, GridOverlay, ElementPreview
│   ├── hooks/        useBuilderState.ts, usePlaceElement.ts, useBuilderHistory.ts
│   └── store/        builderStore.ts (Zustand: selectedElement, placedElements, zoom, pan)
└── game/
    ├── components/   GameCanvas, GameHUD, ConnectionStatus, PlayerCount, LeaveButton, ControlsHint, MiniMap
    ├── hooks/        useGameSocket.ts, usePlayerMovement.ts, useRemotePlayers.ts
    └── store/        gameStore.ts (Zustand: connectionState, players map, localPlayer)
```

### State management split

| Layer | Tool | Contents |
|---|---|---|
| Server state | React Query | Users, spaces, map elements (REST responses) |
| UI / client state | Zustand | Auth token, builder selection, game connection status |
| Render state | PixiJS internal | Player sprites, positions, animations — never in React |

**Critical rule:** Player positions never enter React state. The WS handler updates PixiJS container positions directly. React only re-renders for HUD overlays (player count, connection status).

### API client (`lib/api/client.ts`)

```ts
const apiClient = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL })

apiClient.interceptors.request.use(config => {
  const token = authStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

apiClient.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) authStore.getState().logout()
    return Promise.reject(err)
  }
)
```

### WebSocket abstraction (`lib/ws/gameSocket.ts`)

```ts
class GameSocket {
  private ws: WebSocket | null = null
  private handlers = new Map<WsEventType, Set<Function>>()

  connect(spaceId: string, token: string): void
  disconnect(): void
  sendMove(x: number, y: number, direction: string): void
  on(type: WsEventType, handler: Function): () => void  // returns unsubscribe fn
  reconnect(): void  // exponential backoff, max 5 attempts
}

export const gameSocket = new GameSocket()  // singleton
```

---

## 9. Rendering Strategy (PixiJS)

### Canvas setup (`features/game/components/GameCanvas.tsx`)

```
GameCanvas (React component)
  └── mounts <canvas> ref
  └── on mount: initializes PixiJS Application
        ├── Stage (root container)
        │   ├── TileLayer     (static floor/grid — rendered once, cached as texture)
        │   ├── ObjectLayer   (walls, desks, plants — static after room join)
        │   └── PlayerLayer   (dynamic — one Container per player)
        │       └── PlayerContainer
        │           ├── Graphics (colored circle + initial) ← v1; Phase 5 upgrades to DiceBear sprite
        │           ├── Text    (name tag)
        │           └── glow filter
  └── ticker: runs every frame at 60fps
        └── for each remote player: lerp renderX/Y toward targetX/Y (factor 0.2)
        └── for local player: apply velocity from input state
        └── camera: translate Stage to keep local player centered
```

### Movement interpolation

```ts
// In PixiJS ticker (every frame, ~16ms)
app.ticker.add(() => {
  remotePlayers.forEach((sprite, userId) => {
    sprite.x += (sprite.targetX - sprite.x) * LERP_FACTOR   // 0.2
    sprite.y += (sprite.targetY - sprite.y) * LERP_FACTOR
  })
})

// On PLAYER_MOVED WS event
sprite.targetX = event.x * TILE_SIZE
sprite.targetY = event.y * TILE_SIZE
```

### Local player input

```ts
// usePlayerMovement hook — runs on keydown/keyup
// Updates local velocity vector, sends MOVE to WS server
// Moves PixiJS sprite immediately (optimistic)
// If server sends a correction, snaps to server position
```

### Performance rules
- `TileLayer` and `ObjectLayer` are rendered **once** on room join, then converted to `RenderTexture` (cached sprite). Static elements never re-draw.
- `PlayerLayer` is the only dynamic layer — redrawn every tick.
- React never touches canvas after initial mount. All updates go through PixiJS API directly.
- Target: 60fps with 50 concurrent players in a room.

---

## 10. UI/UX Details

### Landing page sections
1. Hero — headline, sub-headline, CTA ("Get Started Free"), animated demo screenshot
2. Features — 3 cards (Create Spaces, Build Your World, Invite Your Team)
3. Social proof placeholder (can add later)
4. Footer (links, copyright)

### Dashboard
- Left icon sidebar (collapsed by default, 56px wide): logo, Spaces nav item, Settings, Avatar/logout
- Main area: "My Spaces" heading + "New Space" button, 3-column grid of `SpaceCard`
- `SpaceCard`: thumbnail preview, name, online count badge, hover actions (Enter, Edit, Delete)
- Empty state: illustration + "Create your first space" CTA
- Loading: `SpaceSkeleton` cards (shimmer animation)

### Builder
- Top toolbar: space name (editable), undo/redo, zoom %, Save button
- Left palette (72px): categorized elements (Walls, Furniture, Nature, Doors) with emoji icons
- Canvas: PixiJS renderer in builder mode — click to place, right-click to delete, drag to pan, scroll to zoom
- Snap-to-grid: always on (16px tile size in editor)
- Selected element: highlighted in palette, ghost preview follows cursor on canvas
- Save: `PUT /api/spaces/:id/elements` with full element array

### Game view
- Full-screen PixiJS canvas (no scrollbars)
- DOM overlay (absolute positioned): top HUD bar, controls hint (fades after 5s), mini-map
- HUD: space name + green dot, stacked avatars + online count, Leave button
- Mini-map: 60×48px, shows room layout + player dots
- Keyboard: WASD or arrow keys for movement
- On disconnect: toast notification + auto-reconnect with spinner overlay

### Toast notifications (react-hot-toast or Sonner)
- Space created / deleted
- Save successful in builder
- Connection lost / reconnecting
- Auth errors

### Dark mode
- Tailwind `dark:` variants throughout
- Toggle in dashboard sidebar
- Persisted in `localStorage`

---

## 11. Deployment

| Component | Platform | Notes |
|---|---|---|
| Frontend | Vercel | `apps/frontend`, auto-deploys on push to `main` |
| Backend | Railway / Render / Fly.io | Long-lived server required for WebSocket support |
| Database | Railway Postgres / Neon | Managed Postgres, connection pooling via Prisma |

Environment variables:
```
# Frontend
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_WS_URL=wss://api.yourdomain.com

# Backend
DATABASE_URL=postgresql://...
JWT_SECRET=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=https://api.yourdomain.com/api/auth/google/callback
CLIENT_URL=https://yourdomain.com
```

---

## 12. Build Roadmap

### Phase 1 — Foundation (Week 1)
1. Turborepo setup, shared package, TypeScript configs
2. Prisma schema + migrations
3. Express server scaffold (health check, CORS, JWT middleware)
4. Auth endpoints (register, login, Google OAuth)
5. Auth store + login/signup pages (frontend)

### Phase 2 — Spaces CRUD (Week 2)
6. Space REST endpoints (create, list, get, delete)
7. Dashboard page (space grid, create modal, delete confirm, empty state, skeletons)
8. React Query integration + API client

### Phase 3 — Builder (Week 3)
9. Builder page scaffold (layout, palette, toolbar)
10. PixiJS builder canvas (grid, place/delete elements, snap-to-grid)
11. Save/load map elements (REST)
12. Zoom, pan, undo/redo

### Phase 4 — Real-time Game (Week 4)
13. WebSocket server (RoomManager, JOIN/MOVE/LEAVE handlers)
14. Game canvas (PixiJS, tile layer, object layer, player layer)
15. Local player movement (keyboard input, optimistic updates)
16. Remote player sync (lerp interpolation)
17. HUD overlay, mini-map, controls hint

### Phase 5 — Polish (Week 5)
18. Landing page
19. DiceBear avatars (replace colored circles)
20. Framer Motion animations (page transitions, modals)
21. Dark mode
22. Toast notifications
23. Reconnect logic + error boundaries
24. Loading skeletons everywhere
25. Responsive layout (mobile-friendly dashboard + builder)

### Phase 6 — Production Readiness
26. Jest tests (auth, spaces API, RoomManager unit tests)
27. Environment variable setup + deployment configs
28. Vercel + Railway deployment
29. `.env.example` files, README

---

## 13. Space Access Model (v1)

In v1, **any authenticated user can enter any space** by navigating to `/space/:slug`. There is no membership invite flow. The `SpaceMember` model is persisted in the schema for future use but membership is not enforced at the API level — all space reads are public to authenticated users. Only delete and edit operations are restricted to the space owner.

This keeps the v1 scope manageable and means users can share a space URL directly with teammates.

---

## 14. Out of Scope (v1)

- Voice/video chat
- In-space text chat
- Custom avatar uploads
- Space templates
- Billing / subscription tiers
- Mobile game controls (touch joystick)
- Space sharing via invite link (members are added manually)
- Spectator mode
