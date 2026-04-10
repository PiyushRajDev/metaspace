import { Response } from 'express'
import { CreateSpaceInputSchema, SaveElementsInputSchema } from '@metaspace/shared'
import * as spacesService from '../services/spaces.service.js'
import { AuthRequest } from '../middleware/auth.js'

export async function createSpace(req: AuthRequest, res: Response) {
  if (!req.userId) return res.status(401).json({ error: 'Unauthorized' })
  const parsed = CreateSpaceInputSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() })
  try {
    const space = await spacesService.createSpace(req.userId, parsed.data)
    res.status(201).json(space)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    const status = (err as { status?: number }).status ?? 500
    res.status(status).json({ error: message })
  }
}

export async function listSpaces(req: AuthRequest, res: Response) {
  if (!req.userId) return res.status(401).json({ error: 'Unauthorized' })
  try {
    const spaces = await spacesService.listSpaces(req.userId)
    res.json(spaces)
  } catch {
    res.status(500).json({ error: 'Internal server error' })
  }
}

export async function getSpaceBySlug(req: AuthRequest, res: Response) {
  const space = await spacesService.getSpaceBySlug(req.params.slug)
  if (!space) return res.status(404).json({ error: 'Space not found' })
  res.json(space)
}

export async function deleteSpace(req: AuthRequest, res: Response) {
  if (!req.userId) return res.status(401).json({ error: 'Unauthorized' })
  try {
    await spacesService.deleteSpace(req.params.id, req.userId)
    res.status(204).send()
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    const status = (err as { status?: number }).status ?? 500
    res.status(status).json({ error: message })
  }
}

export async function saveElements(req: AuthRequest, res: Response) {
  if (!req.userId) return res.status(401).json({ error: 'Unauthorized' })
  const parsed = SaveElementsInputSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() })
  try {
    const elements = await spacesService.saveElements(req.params.id, req.userId, parsed.data.elements)
    res.json(elements)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    const status = (err as { status?: number }).status ?? 500
    res.status(status).json({ error: message })
  }
}

export async function getElements(req: AuthRequest, res: Response) {
  try {
    const elements = await spacesService.getElements(req.params.id)
    res.json(elements)
  } catch {
    res.status(500).json({ error: 'Internal server error' })
  }
}
