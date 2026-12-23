import { Response } from 'express'

/** Services throw errors with a `status` when the message is safe to show. */
export function sendError(res: Response, err: unknown): void {
  const status = (err as { status?: number }).status
  if (status && err instanceof Error) {
    res.status(status).json({ error: err.message })
    return
  }
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
}
