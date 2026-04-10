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
