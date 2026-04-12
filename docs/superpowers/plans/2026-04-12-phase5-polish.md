# Phase 5: Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish the existing Metaspace frontend to production quality — dark mode, DiceBear avatars, landing page animations, responsive layout, error boundaries, and loading skeletons.

**Architecture:** All dark mode state lives in a Zustand store persisted to localStorage, synced to the `html` element's `dark` class by a `ThemeProvider` client component. DiceBear avatars are generated synchronously via a pure utility function using `@dicebear/core` + `@dicebear/collection`. Framer Motion is already installed and used in modals; we extend it to page-level entrance animations. Error boundaries use Next.js App Router `error.tsx` conventions.

**Tech Stack:** Next.js 14 App Router, Tailwind CSS (`darkMode: 'class'`), Zustand v4, framer-motion v11, `@dicebear/core` v9 + `@dicebear/collection` v9, react-hot-toast (already wired)

**Already complete (do not re-implement):**
- Toast notifications — `useCreateSpace`, `useDeleteSpace`, `useSaveElements` all call `toast.success/error`
- WS reconnect logic — `GameSocket` has exponential backoff; `ConnectionStatus` renders the state
- Modal animations — `framer-motion` `AnimatePresence` in `Modal.tsx`
- SpaceCard hover — `whileHover={{ y: -2 }}` already in `SpaceCard.tsx`

---

## File Map

**Create:**
- `apps/frontend/src/lib/themeStore.ts` — Zustand theme store (dark: boolean, toggle fn), persisted to localStorage
- `apps/frontend/src/components/ThemeProvider.tsx` — client component that syncs store → html.classList

**Modify:**
- `apps/frontend/tailwind.config.ts` — add `./src/features/**/*.{ts,tsx}` content path + `darkMode: 'class'`
- `apps/frontend/src/lib/providers.tsx` — mount `ThemeProvider`
- `apps/frontend/src/app/(app)/layout.tsx` — Sidebar: dark: variants, dark mode toggle button, DiceBear avatar
- `apps/frontend/src/app/(auth)/layout.tsx` — dark: variants
- `apps/frontend/src/app/page.tsx` — footer + responsive grid + Framer Motion animations + dark: variants
- `apps/frontend/src/components/ui/Button.tsx` — dark: variants on secondary/ghost
- `apps/frontend/src/components/ui/Input.tsx` — dark: variants
- `apps/frontend/src/components/ui/Modal.tsx` — dark: variants
- `apps/frontend/src/components/ui/Skeleton.tsx` — dark: variants
- `apps/frontend/src/features/spaces/components/SpaceGrid.tsx` — responsive grid + dark: variants
- `apps/frontend/src/features/spaces/components/SpaceCard.tsx` — dark: variants
- `apps/frontend/src/features/spaces/components/SpaceSkeleton.tsx` — dark: variants
- `apps/frontend/src/features/spaces/components/EmptyState.tsx` — dark: variants
- `apps/frontend/src/features/spaces/components/CreateSpaceModal.tsx` — no changes needed (uses Modal)
- `apps/frontend/src/features/builder/components/BuilderToolbar.tsx` — dark: variants
- `apps/frontend/src/features/builder/components/ElementPalette.tsx` — dark: variants
- `apps/frontend/src/app/(app)/builder/[id]/page.tsx` — builder skeleton loading state
- `apps/frontend/src/features/game/components/GameHUD.tsx` — DiceBear stacked avatars + dark: variants
- `apps/frontend/src/features/game/components/ConnectionStatus.tsx` — dark: variants

**Create (error boundaries):**
- `apps/frontend/src/app/error.tsx`
- `apps/frontend/src/app/(app)/error.tsx`
- `apps/frontend/src/app/(app)/builder/[id]/error.tsx`
- `apps/frontend/src/app/(app)/space/[slug]/error.tsx`

---

## Task 1: Fix Tailwind config

**Files:**
- Modify: `apps/frontend/tailwind.config.ts`

- [ ] **Step 1: Update tailwind.config.ts**

Replace the full file content:

```ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [],
}

export default config
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/tailwind.config.ts
git commit -m "feat(polish): fix Tailwind content paths and enable dark mode class strategy"
```

---

## Task 2: Dark mode infrastructure

**Files:**
- Create: `apps/frontend/src/lib/themeStore.ts`
- Create: `apps/frontend/src/components/ThemeProvider.tsx`
- Modify: `apps/frontend/src/lib/providers.tsx`

- [ ] **Step 1: Create the theme store**

```ts
// apps/frontend/src/lib/themeStore.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ThemeState {
  dark: boolean
  toggle: () => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      dark: false,
      toggle: () => set((s) => ({ dark: !s.dark })),
    }),
    { name: 'metaspace-theme' },
  ),
)
```

- [ ] **Step 2: Create ThemeProvider**

```tsx
// apps/frontend/src/components/ThemeProvider.tsx
'use client'
import { useEffect } from 'react'
import { useThemeStore } from '@/lib/themeStore'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const dark = useThemeStore((s) => s.dark)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return <>{children}</>
}
```

- [ ] **Step 3: Wire ThemeProvider into Providers**

Replace the full content of `apps/frontend/src/lib/providers.tsx`:

```tsx
'use client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { useState } from 'react'
import { ThemeProvider } from '@/components/ThemeProvider'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  }))

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        {children}
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      </ThemeProvider>
    </QueryClientProvider>
  )
}
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add apps/frontend/src/lib/themeStore.ts \
        apps/frontend/src/components/ThemeProvider.tsx \
        apps/frontend/src/lib/providers.tsx
git commit -m "feat(dark-mode): add ThemeProvider and Zustand theme store persisted to localStorage"
```

---

## Task 3: Dark mode — UI primitives

**Files:**
- Modify: `apps/frontend/src/components/ui/Button.tsx`
- Modify: `apps/frontend/src/components/ui/Input.tsx`
- Modify: `apps/frontend/src/components/ui/Modal.tsx`
- Modify: `apps/frontend/src/components/ui/Skeleton.tsx`

- [ ] **Step 1: Update Button.tsx**

Replace the `variants` object inside `Button`:

```ts
const variants = {
  primary: 'bg-violet-600 text-white hover:bg-violet-700 focus:ring-violet-500',
  secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200 focus:ring-gray-400 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600',
  ghost: 'text-gray-600 hover:bg-gray-100 focus:ring-gray-400 dark:text-gray-300 dark:hover:bg-gray-700',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
}
```

- [ ] **Step 2: Update Input.tsx**

Replace the input className template literal and label:

```tsx
{label && (
  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
    {label}
  </label>
)}
<input
  ref={ref}
  className={cn(
    'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 transition focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-500 dark:focus:border-violet-400 dark:focus:ring-violet-400',
    error && 'border-red-500 focus:border-red-500 focus:ring-red-500',
    className,
  )}
  {...props}
/>
{error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
```

- [ ] **Step 3: Update Modal.tsx**

Add dark: variants to the modal panel `className` and title:

```tsx
<motion.div
  initial={{ opacity: 0, scale: 0.95, y: 8 }}
  animate={{ opacity: 1, scale: 1, y: 0 }}
  exit={{ opacity: 0, scale: 0.95, y: 8 }}
  transition={{ type: 'spring', duration: 0.25 }}
  className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-800"
>
  <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
  {children}
</motion.div>
```

- [ ] **Step 4: Update Skeleton.tsx**

Read the current Skeleton file first, then add dark variant. Replace with:

```tsx
import { cn } from '@/lib/utils'

interface SkeletonProps { className?: string }

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div className={cn('animate-pulse rounded-md bg-gray-200 dark:bg-gray-700', className)} />
  )
}
```

- [ ] **Step 5: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add apps/frontend/src/components/ui/
git commit -m "feat(dark-mode): apply dark variants to Button, Input, Modal, Skeleton primitives"
```

---

## Task 4: Dark mode — auth + landing page

**Files:**
- Modify: `apps/frontend/src/app/(auth)/layout.tsx`
- Modify: `apps/frontend/src/app/page.tsx`

- [ ] **Step 1: Update auth layout**

Replace the full file:

```tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-950">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-200 dark:bg-gray-900 dark:ring-gray-700">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
            <span className="text-lg font-bold text-white">M</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Metaspace</h1>
        </div>
        {children}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Update landing page with dark variants**

We will update the landing page with dark variants in Task 8 (which also adds animations and footer). Skip for now — the two tasks touch the same file and Task 8 will write the complete replacement.

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/app/\(auth\)/layout.tsx
git commit -m "feat(dark-mode): apply dark variants to auth layout"
```

---

## Task 5: Dark mode — app layout (Sidebar) + dashboard components

**Files:**
- Modify: `apps/frontend/src/app/(app)/layout.tsx`
- Modify: `apps/frontend/src/features/spaces/components/SpaceGrid.tsx`
- Modify: `apps/frontend/src/features/spaces/components/SpaceCard.tsx`
- Modify: `apps/frontend/src/features/spaces/components/SpaceSkeleton.tsx`
- Modify: `apps/frontend/src/features/spaces/components/EmptyState.tsx`

- [ ] **Step 1: Update (app)/layout.tsx**

Replace the full file (adds dark variants + dark mode toggle button + DiceBear is done in Task 7; for now just add dark variants and toggle):

```tsx
'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/features/auth/store/authStore'
import { useThemeStore } from '@/lib/themeStore'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const token = useAuthStore((s) => s.token)

  useEffect(() => {
    if (!token) router.replace('/login')
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!token) return null
  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}

function Sidebar() {
  const { user, logout } = useAuthStore()
  const { dark, toggle } = useThemeStore()

  return (
    <aside className="flex w-14 flex-col items-center border-r border-gray-200 bg-white py-4 gap-6 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
        <span className="text-sm font-bold text-white">M</span>
      </div>
      <nav className="flex flex-1 flex-col items-center gap-2">
        <a
          href="/dashboard"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
          title="Spaces"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
          </svg>
        </a>
      </nav>
      {/* Dark mode toggle */}
      <button
        onClick={toggle}
        title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 transition-colors dark:text-gray-400 dark:hover:bg-gray-800"
      >
        {dark ? (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        ) : (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        )}
      </button>
      <button
        onClick={logout}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-violet-700 text-sm font-semibold hover:bg-violet-200 transition-colors dark:bg-violet-900 dark:text-violet-300 dark:hover:bg-violet-800"
        title={user?.username}
      >
        {user?.username?.[0]?.toUpperCase() ?? '?'}
      </button>
    </aside>
  )
}
```

- [ ] **Step 2: Update SpaceGrid.tsx**

Replace full content (adds dark variant + responsive grid breakpoints):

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
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">My Spaces</h1>
        <Button onClick={() => setShowCreate(true)}>+ New Space</Button>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <SpaceSkeleton key={i} />)}
        </div>
      ) : !spaces?.length ? (
        <EmptyState onCreateClick={() => setShowCreate(true)} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {spaces.map((space) => <SpaceCard key={space.id} space={space} />)}
        </div>
      )}
      <CreateSpaceModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  )
}
```

- [ ] **Step 3: Update SpaceCard.tsx**

Add dark: variants to the card container, title, and subtitle:

```tsx
'use client'
import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Space } from '@metaspace/shared'
import { Button } from '@/components/ui/Button'
import { DeleteConfirmModal } from './DeleteConfirmModal'

interface SpaceCardProps { space: Space }

export function SpaceCard({ space }: SpaceCardProps) {
  const [showDelete, setShowDelete] = useState(false)

  return (
    <>
      <motion.div
        whileHover={{ y: -2 }}
        className="group relative rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
      >
        <div className="mb-3 h-28 w-full rounded-lg bg-gradient-to-br from-violet-100 to-purple-50 flex items-center justify-center overflow-hidden dark:from-violet-900/40 dark:to-purple-900/40">
          {space.thumbnail
            ? <img src={space.thumbnail} alt={space.name} className="h-full w-full object-cover" />
            : <span className="text-3xl font-bold text-violet-300">{space.name[0]?.toUpperCase()}</span>
          }
        </div>
        <h3 className="mb-1 font-semibold text-gray-900 truncate dark:text-gray-100">{space.name}</h3>
        <p className="text-xs text-gray-400 dark:text-gray-500">{space.width}×{space.height} tiles</p>
        <div className="absolute inset-x-4 bottom-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Link href={`/space/${space.slug}`} className="flex-1">
            <Button size="sm" className="w-full">Enter</Button>
          </Link>
          <Link href={`/builder/${space.id}`}>
            <Button size="sm" variant="secondary">Edit</Button>
          </Link>
          <Button size="sm" variant="ghost" onClick={() => setShowDelete(true)}>
            <svg className="h-4 w-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </Button>
        </div>
      </motion.div>
      <DeleteConfirmModal open={showDelete} onClose={() => setShowDelete(false)} space={space} />
    </>
  )
}
```

- [ ] **Step 4: Update SpaceSkeleton.tsx**

```tsx
import { Skeleton } from '@/components/ui/Skeleton'

export function SpaceSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
      <Skeleton className="mb-3 h-28 w-full" />
      <Skeleton className="mb-2 h-4 w-3/4" />
      <Skeleton className="h-3 w-1/3" />
    </div>
  )
}
```

- [ ] **Step 5: Update EmptyState.tsx**

```tsx
import { Button } from '@/components/ui/Button'

interface Props { onCreateClick: () => void }

export function EmptyState({ onCreateClick }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 dark:bg-violet-900/30">
        <svg className="h-8 w-8 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      </div>
      <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-gray-100">No spaces yet</h3>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">Create your first virtual space to get started.</p>
      <Button onClick={onCreateClick}>Create your first space</Button>
    </div>
  )
}
```

- [ ] **Step 6: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add apps/frontend/src/app/\(app\)/layout.tsx \
        apps/frontend/src/features/spaces/components/
git commit -m "feat(dark-mode): apply dark variants to app layout, sidebar toggle, and dashboard components"
```

---

## Task 6: Dark mode — builder + game overlay components

**Files:**
- Modify: `apps/frontend/src/features/builder/components/BuilderToolbar.tsx`
- Modify: `apps/frontend/src/features/builder/components/ElementPalette.tsx`
- Modify: `apps/frontend/src/features/game/components/GameHUD.tsx`
- Modify: `apps/frontend/src/features/game/components/ConnectionStatus.tsx`

- [ ] **Step 1: Update BuilderToolbar.tsx**

Replace full content (adds dark: variants):

```tsx
'use client'
import { useBuilderStore } from '../store/builderStore'

interface BuilderToolbarProps {
  spaceName: string
  isSaving: boolean
  onSave: () => void
}

export function BuilderToolbar({ spaceName, isSaving, onSave }: BuilderToolbarProps) {
  const { historyIndex, history, zoom, undo, redo } = useBuilderStore()
  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-900">
      <a
        href="/dashboard"
        className="mr-2 flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors dark:hover:bg-gray-800 dark:hover:text-gray-300"
        title="Back to dashboard"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </a>

      <span className="max-w-[180px] truncate font-semibold text-gray-900 dark:text-gray-100">{spaceName}</span>

      <div className="flex-1" />

      <button
        onClick={undo}
        disabled={!canUndo}
        title="Undo (Ctrl+Z)"
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors dark:text-gray-400 dark:hover:bg-gray-800"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 010 16H3" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10l4-4M3 10l4 4" />
        </svg>
      </button>
      <button
        onClick={redo}
        disabled={!canRedo}
        title="Redo (Ctrl+Y)"
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors dark:text-gray-400 dark:hover:bg-gray-800"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10H11a8 8 0 000 16h10" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10l-4-4M21 10l-4 4" />
        </svg>
      </button>

      <span className="w-12 text-center text-sm tabular-nums text-gray-500 dark:text-gray-400">
        {Math.round(zoom * 100)}%
      </span>

      <button
        onClick={onSave}
        disabled={isSaving}
        className="rounded-lg bg-violet-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        {isSaving ? 'Saving…' : 'Save'}
      </button>
    </header>
  )
}
```

- [ ] **Step 2: Update ElementPalette.tsx**

Replace full content (adds dark: variants):

```tsx
'use client'
import { ElementType } from '@metaspace/shared'
import { useBuilderStore } from '../store/builderStore'

const CATEGORIES = [
  { label: 'Walls',     items: [{ type: 'wall'   as ElementType, emoji: '🧱', title: 'Wall'   }] },
  { label: 'Floors',    items: [{ type: 'floor'  as ElementType, emoji: '⬜', title: 'Floor'  }] },
  { label: 'Furniture', items: [{ type: 'desk'   as ElementType, emoji: '🖥️', title: 'Desk'   }, { type: 'chair' as ElementType, emoji: '🪑', title: 'Chair' }] },
  { label: 'Nature',    items: [{ type: 'plant'  as ElementType, emoji: '🌿', title: 'Plant'  }] },
  { label: 'Doors',     items: [{ type: 'door'   as ElementType, emoji: '🚪', title: 'Door'   }, { type: 'window' as ElementType, emoji: '🪟', title: 'Window' }] },
]

export function ElementPalette() {
  const { selectedType, selectType } = useBuilderStore()

  return (
    <aside className="flex w-[72px] flex-col gap-4 border-r border-gray-200 bg-white py-4 overflow-y-auto shrink-0 dark:border-gray-700 dark:bg-gray-900">
      {CATEGORIES.map((cat) => (
        <div key={cat.label} className="flex flex-col items-center gap-1">
          <span className="text-[9px] font-medium uppercase tracking-wide text-gray-400 px-1 text-center leading-tight dark:text-gray-500">
            {cat.label}
          </span>
          {cat.items.map(({ type, emoji, title }) => {
            const isSelected = selectedType === type
            return (
              <button
                key={type}
                title={title}
                onClick={() => selectType(isSelected ? null : type)}
                className={[
                  'flex h-11 w-11 flex-col items-center justify-center rounded-lg text-xl transition-colors',
                  isSelected
                    ? 'bg-violet-100 ring-2 ring-violet-500 dark:bg-violet-900/50'
                    : 'hover:bg-gray-100 text-gray-600 dark:hover:bg-gray-800',
                ].join(' ')}
              >
                {emoji}
              </button>
            )
          })}
        </div>
      ))}
    </aside>
  )
}
```

- [ ] **Step 3: Update GameHUD.tsx — dark variants only (DiceBear avatars added in Task 7)**

Replace full content:

```tsx
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { gameSocket } from '@/lib/ws/gameSocket'
import { useGameStore } from '../store/gameStore'

interface Props { spaceName: string }

export function GameHUD({ spaceName }: Props) {
  const router = useRouter()
  const playerCount = useGameStore((s) => s.players.length)
  const [showHint, setShowHint] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 5000)
    return () => clearTimeout(timer)
  }, [])

  const handleLeave = () => {
    gameSocket.sendLeave()
    router.push('/dashboard')
  }

  return (
    <>
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-3 rounded-full bg-white/90 shadow-md px-4 py-2 backdrop-blur-sm dark:bg-gray-900/90 dark:shadow-black/40">
        <span className="h-2 w-2 rounded-full bg-green-500" />
        <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">{spaceName}</span>
        <span className="text-xs text-gray-500 dark:text-gray-400">{playerCount} {playerCount === 1 ? 'player' : 'players'}</span>
        <button
          onClick={handleLeave}
          className="ml-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-200 transition-colors dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
        >
          Leave
        </button>
      </div>

      {showHint && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-black/60 px-4 py-2 text-xs text-white backdrop-blur-sm">
          Use <kbd className="rounded bg-white/20 px-1">WASD</kbd> or arrow keys to move
        </div>
      )}
    </>
  )
}
```

- [ ] **Step 4: Update ConnectionStatus.tsx — dark variants**

Replace full content:

```tsx
'use client'
import { useGameStore } from '../store/gameStore'

export function ConnectionStatus() {
  const connectionState = useGameStore((s) => s.connectionState)
  const reconnectAttempt = useGameStore((s) => s.reconnectAttempt)

  if (connectionState === 'connected' || connectionState === 'idle') return null

  if (connectionState === 'failed') {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm">
        <div className="rounded-xl bg-white p-6 shadow-xl text-center max-w-xs dark:bg-gray-800">
          <p className="text-sm font-semibold text-red-600 mb-1 dark:text-red-400">Connection failed</p>
          <p className="text-xs text-gray-500 mb-4 dark:text-gray-400">Could not reach the server after multiple attempts.</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const message = connectionState === 'disconnected'
    ? `Reconnecting… (attempt ${reconnectAttempt}/5)`
    : 'Connecting…'

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/30 border-t-white" />
        <p className="text-sm font-medium text-white">{message}</p>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add apps/frontend/src/features/builder/components/ \
        apps/frontend/src/features/game/components/GameHUD.tsx \
        apps/frontend/src/features/game/components/ConnectionStatus.tsx
git commit -m "feat(dark-mode): apply dark variants to builder toolbar, palette, and game overlays"
```

---

## Task 7: DiceBear avatars

**Files:**
- Create: `apps/frontend/src/lib/avatar.ts`
- Modify: `apps/frontend/src/app/(app)/layout.tsx`
- Modify: `apps/frontend/src/features/game/components/GameHUD.tsx`

- [ ] **Step 1: Create avatar utility**

```ts
// apps/frontend/src/lib/avatar.ts
import { createAvatar } from '@dicebear/core'
import { adventurer } from '@dicebear/collection'

/**
 * Returns a data URI for a DiceBear adventurer avatar.
 * Deterministic: same seed always returns the same image.
 */
export function getAvatarDataUri(seed: string): string {
  const svg = createAvatar(adventurer, { seed, size: 64 }).toString()
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
```

- [ ] **Step 2: Update Sidebar in (app)/layout.tsx to use DiceBear**

In `apps/frontend/src/app/(app)/layout.tsx`, add the import and replace the avatar button at the bottom of `Sidebar`:

Add this import at the top (after existing imports):
```ts
import { getAvatarDataUri } from '@/lib/avatar'
```

Replace the avatar `<button>` at the bottom of the `Sidebar` function:
```tsx
<button
  onClick={logout}
  title={`${user?.username} — click to logout`}
  className="flex h-9 w-9 items-center justify-center rounded-full overflow-hidden ring-2 ring-transparent hover:ring-violet-400 transition-all"
>
  {user?.avatarSeed ? (
    <img
      src={getAvatarDataUri(user.avatarSeed)}
      alt={user.username}
      className="h-full w-full object-cover"
    />
  ) : (
    <span className="flex h-full w-full items-center justify-center bg-violet-100 text-violet-700 text-sm font-semibold dark:bg-violet-900 dark:text-violet-300">
      {user?.username?.[0]?.toUpperCase() ?? '?'}
    </span>
  )}
</button>
```

**Note:** `User` type from `@metaspace/shared` has `avatarSeed: string`. The `useAuthStore`'s `user` is typed as `User`. So `user.avatarSeed` is always present once logged in.

- [ ] **Step 3: Update GameHUD to show stacked DiceBear avatars**

Replace the full content of `apps/frontend/src/features/game/components/GameHUD.tsx`:

```tsx
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { gameSocket } from '@/lib/ws/gameSocket'
import { useGameStore } from '../store/gameStore'
import { getAvatarDataUri } from '@/lib/avatar'

interface Props { spaceName: string }

const MAX_AVATARS = 4

export function GameHUD({ spaceName }: Props) {
  const router = useRouter()
  const players = useGameStore((s) => s.players)
  const [showHint, setShowHint] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 5000)
    return () => clearTimeout(timer)
  }, [])

  const handleLeave = () => {
    gameSocket.sendLeave()
    router.push('/dashboard')
  }

  const shown = players.slice(0, MAX_AVATARS)
  const overflow = players.length - MAX_AVATARS

  return (
    <>
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-3 rounded-full bg-white/90 shadow-md px-4 py-2 backdrop-blur-sm dark:bg-gray-900/90 dark:shadow-black/40">
        <span className="h-2 w-2 rounded-full bg-green-500" />
        <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">{spaceName}</span>

        {/* Stacked avatars */}
        <div className="flex items-center">
          {shown.map((p, i) => (
            <div
              key={p.userId}
              title={p.username}
              style={{ marginLeft: i === 0 ? 0 : -8, zIndex: shown.length - i }}
              className="relative h-6 w-6 rounded-full overflow-hidden ring-2 ring-white dark:ring-gray-900"
            >
              <img
                src={getAvatarDataUri(p.avatarSeed)}
                alt={p.username}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
          {overflow > 0 && (
            <div
              style={{ marginLeft: -8 }}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-200 ring-2 ring-white text-[10px] font-semibold text-gray-600 dark:bg-gray-700 dark:ring-gray-900 dark:text-gray-300"
            >
              +{overflow}
            </div>
          )}
        </div>

        <span className="text-xs text-gray-500 dark:text-gray-400">
          {players.length} {players.length === 1 ? 'player' : 'players'}
        </span>
        <button
          onClick={handleLeave}
          className="ml-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-200 transition-colors dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
        >
          Leave
        </button>
      </div>

      {showHint && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-black/60 px-4 py-2 text-xs text-white backdrop-blur-sm">
          Use <kbd className="rounded bg-white/20 px-1">WASD</kbd> or arrow keys to move
        </div>
      )}
    </>
  )
}
```

- [ ] **Step 4: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add apps/frontend/src/lib/avatar.ts \
        apps/frontend/src/app/\(app\)/layout.tsx \
        apps/frontend/src/features/game/components/GameHUD.tsx
git commit -m "feat(polish): add DiceBear avatars to sidebar and game HUD player stack"
```

---

## Task 8: Landing page polish (footer + responsive + Framer Motion)

**Files:**
- Modify: `apps/frontend/src/app/page.tsx`

- [ ] **Step 1: Replace landing page with animated, responsive, dark-mode version**

The landing page needs to be a `'use client'` component because framer-motion hooks cannot run on the server. Replace the full file:

```tsx
'use client'
import Link from 'next/link'
import { motion } from 'framer-motion'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: 'easeOut' },
  }),
}

const FEATURES = [
  {
    title: 'Build Your World',
    icon: '🏗️',
    desc: 'Drag-and-drop map editor with walls, desks, plants, and more.',
  },
  {
    title: 'Move Freely',
    icon: '🎮',
    desc: 'Navigate with keyboard controls. See teammates as animated avatars.',
  },
  {
    title: 'Invite Your Team',
    icon: '👥',
    desc: 'Share your space URL. Anyone with an account can join instantly.',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 md:px-8">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-violet-600 flex items-center justify-center">
            <span className="text-xs font-bold text-white">M</span>
          </div>
          <span className="font-semibold text-gray-900 dark:text-gray-100">Metaspace</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden text-sm text-gray-600 hover:text-gray-900 transition-colors dark:text-gray-400 dark:hover:text-gray-100 sm:block"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
          >
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 py-20 text-center max-w-3xl mx-auto md:px-8 md:py-28">
        <motion.h1
          custom={0}
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="text-4xl font-bold text-gray-900 mb-6 leading-tight dark:text-white md:text-5xl"
        >
          Your team&apos;s virtual office,{' '}
          <span className="text-violet-600">reimagined</span>
        </motion.h1>
        <motion.p
          custom={1}
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="text-lg text-gray-500 mb-10 dark:text-gray-400 md:text-xl"
        >
          Build custom 2D spaces, invite your team, and collaborate in real time.
        </motion.p>
        <motion.div custom={2} initial="hidden" animate="visible" variants={fadeUp}>
          <Link
            href="/signup"
            className="inline-block rounded-xl bg-violet-600 px-8 py-4 text-base font-semibold text-white hover:bg-violet-700 transition-colors shadow-lg shadow-violet-200 dark:shadow-violet-900/40"
          >
            Get started free →
          </Link>
        </motion.div>
      </section>

      {/* Feature cards */}
      <section className="px-6 py-16 max-w-5xl mx-auto md:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              custom={i + 3}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="mb-3 text-3xl">{f.icon}</div>
              <h3 className="mb-2 font-semibold text-gray-900 dark:text-gray-100">{f.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 px-6 py-8 dark:border-gray-800 md:px-8">
        <div className="max-w-5xl mx-auto flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded bg-violet-600 flex items-center justify-center">
              <span className="text-[10px] font-bold text-white">M</span>
            </div>
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Metaspace</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/login" className="text-sm text-gray-500 hover:text-gray-700 transition-colors dark:text-gray-400 dark:hover:text-gray-200">
              Sign in
            </Link>
            <Link href="/signup" className="text-sm text-gray-500 hover:text-gray-700 transition-colors dark:text-gray-400 dark:hover:text-gray-200">
              Sign up
            </Link>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-600">
            © {new Date().getFullYear()} Metaspace. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add apps/frontend/src/app/page.tsx
git commit -m "feat(polish): landing page — footer, responsive grid, Framer Motion entrance animations, dark mode"
```

---

## Task 9: Error boundaries

**Files:**
- Create: `apps/frontend/src/app/error.tsx`
- Create: `apps/frontend/src/app/(app)/error.tsx`
- Create: `apps/frontend/src/app/(app)/builder/[id]/error.tsx`
- Create: `apps/frontend/src/app/(app)/space/[slug]/error.tsx`

In Next.js App Router, `error.tsx` must be `'use client'`. It receives `{ error: Error & { digest?: string }, reset: () => void }`. Placing an `error.tsx` inside a segment automatically wraps that segment's page in a React error boundary.

- [ ] **Step 1: Create root error.tsx**

```tsx
// apps/frontend/src/app/error.tsx
'use client'

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 px-4 dark:bg-gray-950">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-900/20">
        <svg className="h-7 w-7 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      </div>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Something went wrong</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-xs">
        {error.message || 'An unexpected error occurred.'}
      </p>
      <button
        onClick={reset}
        className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
      >
        Try again
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Create (app)/error.tsx**

```tsx
// apps/frontend/src/app/(app)/error.tsx
'use client'

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-900/20">
        <svg className="h-6 w-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      </div>
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {error.message || 'An unexpected error occurred.'}
      </p>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
        >
          Try again
        </button>
        <a
          href="/dashboard"
          className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          Dashboard
        </a>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create builder error.tsx**

```tsx
// apps/frontend/src/app/(app)/builder/[id]/error.tsx
'use client'

export default function BuilderError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4">
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Builder crashed: {error.message || 'unknown error'}
      </p>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
        >
          Reload builder
        </button>
        <a
          href="/dashboard"
          className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          Dashboard
        </a>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create space/game error.tsx**

```tsx
// apps/frontend/src/app/(app)/space/[slug]/error.tsx
'use client'

export default function SpaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-gray-900">
      <p className="text-sm font-medium text-white">
        {error.message || 'Failed to load space.'}
      </p>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
        >
          Retry
        </button>
        <a
          href="/dashboard"
          className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20 transition-colors"
        >
          Dashboard
        </a>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add apps/frontend/src/app/error.tsx \
        "apps/frontend/src/app/(app)/error.tsx" \
        "apps/frontend/src/app/(app)/builder/[id]/error.tsx" \
        "apps/frontend/src/app/(app)/space/[slug]/error.tsx"
git commit -m "feat(polish): add Next.js error boundaries for root, app, builder, and game routes"
```

---

## Task 10: Builder loading skeleton

**Files:**
- Modify: `apps/frontend/src/app/(app)/builder/[id]/page.tsx`

Currently the builder loading state renders `"Loading space…"` in small gray text. Replace with a skeleton layout that mirrors the builder's three-panel structure.

- [ ] **Step 1: Update builder page loading state**

Replace the `isLoading` branch inside `BuilderPage`:

```tsx
if (isLoading) {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Toolbar skeleton */}
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-900">
        <div className="h-7 w-7 rounded-md bg-gray-200 dark:bg-gray-700 animate-pulse" />
        <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
        <div className="flex-1" />
        <div className="h-7 w-7 rounded-md bg-gray-200 dark:bg-gray-700 animate-pulse" />
        <div className="h-7 w-7 rounded-md bg-gray-200 dark:bg-gray-700 animate-pulse" />
        <div className="h-7 w-20 rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse" />
      </div>
      {/* Body: palette + canvas */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex w-[72px] flex-col gap-4 border-r border-gray-200 bg-white py-4 shrink-0 dark:border-gray-700 dark:bg-gray-900">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="mx-auto h-11 w-11 rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse" />
          ))}
        </div>
        <div className="flex-1 bg-gray-100 dark:bg-gray-800 animate-pulse" />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd apps/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add "apps/frontend/src/app/(app)/builder/[id]/page.tsx"
git commit -m "feat(polish): replace builder plain-text loading with skeleton layout"
```

---

## Self-Review

### Spec coverage check (§12 Phase 5 items)

| Item | Task |
|---|---|
| 18. Landing page | Task 8 |
| 19. DiceBear avatars | Task 7 |
| 20. Framer Motion animations | Task 8 (hero + feature cards), Task 2–6 (modal already done) |
| 21. Dark mode | Tasks 1–6 |
| 22. Toast notifications | Already done |
| 23. Reconnect logic + error boundaries | Reconnect already done; boundaries in Task 9 |
| 24. Loading skeletons everywhere | Task 10 (builder); dashboard skeleton already done; game spinner OK |
| 25. Responsive layout | Tasks 5 (dashboard grid), Task 8 (landing grid + nav) |

### Placeholder scan
No TBDs, no "implement later", no vague steps. Every step has complete code.

### Type consistency
- `getAvatarDataUri(seed: string): string` — used consistently in Task 7 (sidebar) and Task 7 step 3 (HUD). Same function name throughout.
- `useThemeStore` — created in Task 2, imported in Tasks 2 and 5 with identical import path `@/lib/themeStore`.
- `ThemeProvider` — created in Task 2, mounted in Task 2 step 3. No other references.
- `Player.avatarSeed` — comes from `@metaspace/shared` `PlayerSchema`, which has `avatarSeed: z.string()`. Confirmed present.
