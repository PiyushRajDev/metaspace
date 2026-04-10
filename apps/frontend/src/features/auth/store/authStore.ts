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
