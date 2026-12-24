import { z } from 'zod'
import { ELEMENT_TYPES, MAX_SPACE_HEIGHT, MAX_SPACE_WIDTH } from '../constants'

export const CreateSpaceInputSchema = z.object({
  name: z.string().min(1).max(50),
  width: z.number().int().min(10).max(MAX_SPACE_WIDTH).default(40),
  height: z.number().int().min(10).max(MAX_SPACE_HEIGHT).default(30),
})

export const MapElementInputSchema = z.object({
  type: z.enum(ELEMENT_TYPES),
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  width: z.number().int().min(1).default(1),
  height: z.number().int().min(1).default(1),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const MapElementSchema = MapElementInputSchema.extend({
  id: z.string(),
  spaceId: z.string(),
})

export const SpaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  ownerId: z.string(),
  width: z.number(),
  height: z.number(),
  thumbnail: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const SpaceWithElementsSchema = SpaceSchema.extend({
  elements: z.array(MapElementSchema),
})

export const SaveElementsInputSchema = z.object({
  elements: z.array(MapElementInputSchema),
})

export type CreateSpaceInput = z.infer<typeof CreateSpaceInputSchema>
export type MapElementInput = z.infer<typeof MapElementInputSchema>
export type MapElement = z.infer<typeof MapElementSchema>
export type Space = z.infer<typeof SpaceSchema>
export type SpaceWithElements = z.infer<typeof SpaceWithElementsSchema>
export type SaveElementsInput = z.infer<typeof SaveElementsInputSchema>
