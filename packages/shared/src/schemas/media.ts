import { z } from 'zod'

export const MediaTokenRequestSchema = z.object({
  spaceId: z.string().min(1),
})

export const MediaTokenResponseSchema = z.object({
  token: z.string().min(1),
  url: z.string().url(),
})

export type MediaTokenRequest = z.infer<typeof MediaTokenRequestSchema>
export type MediaTokenResponse = z.infer<typeof MediaTokenResponseSchema>
