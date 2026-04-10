import { Request, Response } from 'express'
import { RegisterInputSchema, LoginInputSchema } from '@metaspace/shared'
import * as authService from '../services/auth.service.js'
import { AuthRequest } from '../middleware/auth.js'

export async function register(req: Request, res: Response) {
  const parsed = RegisterInputSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() })
  try {
    const result = await authService.register(parsed.data)
    res.status(201).json(result)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    const status = (err as { status?: number }).status ?? 500
    res.status(status).json({ error: message })
  }
}

export async function login(req: Request, res: Response) {
  const parsed = LoginInputSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() })
  try {
    const result = await authService.login(parsed.data)
    res.status(200).json(result)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    const status = (err as { status?: number }).status ?? 500
    res.status(status).json({ error: message })
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  if (!req.userId) return res.status(401).json({ error: 'Unauthorized' })
  try {
    const user = await authService.getMe(req.userId)
    res.json(user)
  } catch {
    res.status(404).json({ error: 'User not found' })
  }
}
