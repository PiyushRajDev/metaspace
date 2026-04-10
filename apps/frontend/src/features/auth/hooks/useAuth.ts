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
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { error?: string } } }).response?.data?.error
      toast.error(message || 'Registration failed')
    },
  })
}
