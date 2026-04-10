'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/features/auth/store/authStore'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const token = useAuthStore(s => s.token)

  useEffect(() => {
    if (!token) router.replace('/login')
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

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
