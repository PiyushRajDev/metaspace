import express from 'express'
import cors from 'cors'
import { config } from './config.js'
import { authRouter } from './routes/auth.js'
import { spacesRouter } from './routes/spaces.js'

export function createApp() {
  const app = express()

  app.use(cors({ origin: config.CLIENT_URL, credentials: true }))
  app.use(express.json())

  app.get('/health', (_req, res) => res.json({ ok: true }))
  app.use('/api/auth', authRouter)
  app.use('/api/spaces', spacesRouter)

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  })

  return app
}
