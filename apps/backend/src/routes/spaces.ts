import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import * as spacesController from '../controllers/spaces.controller.js'

export const spacesRouter = Router()

spacesRouter.use(requireAuth)

spacesRouter.get('/', spacesController.listSpaces)
spacesRouter.post('/', spacesController.createSpace)
spacesRouter.get('/:id/elements', spacesController.getElements)
spacesRouter.put('/:id/elements', spacesController.saveElements)
spacesRouter.delete('/:id', spacesController.deleteSpace)
spacesRouter.get('/:slug', spacesController.getSpaceBySlug)
