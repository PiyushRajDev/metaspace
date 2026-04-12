import { Response } from 'express'
import { MediaTokenRequestSchema } from '@metaspace/shared'
import * as mediaService from '../services/media.service.js'
import { AuthRequest } from '../middleware/auth.js'

export async function createToken(req: AuthRequest, res: Response) {
  if (!req.userId) return res.status(401).json({ error: 'Unauthorized' })

  const parsed = MediaTokenRequestSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() })

  try {
    const result = await mediaService.createToken(req.userId, parsed.data)
    res.status(200).json(result)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    const status = (err as { status?: number }).status ?? 500
    res.status(status).json({ error: message })
  }
}
