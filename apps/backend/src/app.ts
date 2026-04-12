import express from 'express'
import cors from 'cors'
import passport from 'passport'
import { config } from './config.js'
import { authRouter } from './routes/auth.js'
import { mediaRouter } from './routes/media.js'
import { spacesRouter } from './routes/spaces.js'

export function createApp() {
  const app = express()

  app.use(cors({ origin: config.CLIENT_URL, credentials: true }))
  app.use(express.json())
  app.use(passport.initialize())

  app.get('/health', (_req, res) => res.json({ ok: true }))
  app.use('/api/auth', authRouter)
  app.use('/api/media', mediaRouter)
  app.use('/api/spaces', spacesRouter)

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  })

  return app
}
