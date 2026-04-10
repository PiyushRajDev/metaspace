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
