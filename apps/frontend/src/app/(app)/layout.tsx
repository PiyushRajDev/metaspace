'use client'
import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '@/features/auth/store/authStore'
import { useState } from 'react'
import { useGameStore } from '@/features/game/store/gameStore'
import { getAvatarDataUri } from '@/lib/avatar'
import { useThemeStore } from '@/lib/themeStore'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const token = useAuthStore((s) => s.token)

  useEffect(() => {
    // During hydration `token` is still the server's value (null), so ask the
    // store, which has already read the saved session from localStorage.
    if (!useAuthStore.getState().token) router.replace('/login')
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
  const pathname = usePathname()
  const { user, logout } = useAuthStore()
  const { dark, toggle } = useThemeStore()
  const [showSettings, setShowSettings] = useState(false)
  const showMiniMap = useGameStore((s) => s.showMiniMap)
  const showMovementHint = useGameStore((s) => s.showMovementHint)
  const toggleMiniMap = useGameStore((s) => s.toggleMiniMap)
  const toggleMovementHint = useGameStore((s) => s.toggleMovementHint)
  const onSpaceRoute = pathname.startsWith('/space/')

  return (
    <aside className="relative flex w-14 flex-col items-center gap-6 border-r border-gray-200 bg-white py-4 dark:border-gray-800 dark:bg-gray-900">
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
      {onSpaceRoute && (
        <button
          onClick={() => setShowSettings((v) => !v)}
          title="Game settings"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.427 1.756 2.925 0 3.352a1.724 1.724 0 00-1.066 2.572c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.427 1.756-2.925 1.756-3.352 0a1.724 1.724 0 00-2.572-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.427-1.756-2.925 0-3.352a1.724 1.724 0 001.066-2.572c-.94-1.543.826-3.31 2.37-2.37.996.607 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      )}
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
        title={`${user?.username} — click to logout`}
        className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full ring-2 ring-transparent transition-all hover:ring-violet-400"
      >
        {user?.avatarSeed ? (
          <img
            src={getAvatarDataUri(user.avatarSeed)}
            alt={user.username}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-violet-100 text-sm font-semibold text-violet-700 dark:bg-violet-900 dark:text-violet-300">
            {user?.username?.[0]?.toUpperCase() ?? '?'}
          </span>
        )}
      </button>
      {onSpaceRoute && showSettings && (
        <div className="absolute left-16 top-16 z-20 w-48 rounded-xl border border-gray-200 bg-white p-3 shadow-xl dark:border-gray-700 dark:bg-gray-900">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Game Settings
          </p>
          <button
            onClick={toggleMiniMap}
            className="mb-2 flex w-full items-center justify-between rounded-lg bg-gray-100 px-2 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <span>MiniMap</span>
            <span>{showMiniMap ? 'On' : 'Off'}</span>
          </button>
          <button
            onClick={toggleMovementHint}
            className="flex w-full items-center justify-between rounded-lg bg-gray-100 px-2 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <span>Movement Hint</span>
            <span>{showMovementHint ? 'On' : 'Off'}</span>
          </button>
        </div>
      )}
    </aside>
  )
}
