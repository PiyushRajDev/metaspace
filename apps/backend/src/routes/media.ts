import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import * as mediaController from '../controllers/media.controller.js'

export const mediaRouter = Router()

mediaRouter.use(requireAuth)
mediaRouter.post('/token', mediaController.createToken)
