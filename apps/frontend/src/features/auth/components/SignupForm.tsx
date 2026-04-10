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
