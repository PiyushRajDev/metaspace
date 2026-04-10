'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/features/auth/store/authStore'
import { apiClient } from '@/lib/api/client'

export default function AuthCallbackPage() {
  const router = useRouter()
  const { setAuth } = useAuthStore()

  useEffect(() => {
    const hash = window.location.hash
    const token = new URLSearchParams(hash.slice(1)).get('token')
    if (!token) { router.push('/login?error=oauth'); return }
    localStorage.setItem('auth_token', token)
    apiClient.get('/auth/me').then(res => {
      setAuth(token, res.data)
      router.push('/dashboard')
    }).catch(() => router.push('/login?error=oauth'))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-600 border-t-transparent" />
    </div>
  )
}
