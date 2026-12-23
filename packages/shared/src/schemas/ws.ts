import { z } from 'zod'
import { MapElementSchema } from './spaces'

export const PlayerSchema = z.object({
  userId: z.string(),
  username: z.string(),
  avatarSeed: z.string(),
  x: z.number(),
  y: z.number(),
  direction: z.enum(['up', 'down', 'left', 'right']).default('down'),
})

// Client → Server
export const WsJoinSchema = z.object({ type: z.literal('JOIN'), spaceId: z.string(), token: z.string() })
export const WsMoveSchema = z.object({ type: z.literal('MOVE'), x: z.number().int(), y: z.number().int(), direction: z.enum(['up', 'down', 'left', 'right']) })
export const WsStopSchema = z.object({ type: z.literal('STOP') })
export const WsLeaveSchema = z.object({ type: z.literal('LEAVE') })
export const ClientMessageSchema = z.discriminatedUnion('type', [WsJoinSchema, WsMoveSchema, WsStopSchema, WsLeaveSchema])

// Server → Client
export const WsRoomStateSchema = z.object({ type: z.literal('ROOM_STATE'), players: z.array(PlayerSchema), elements: z.array(MapElementSchema) })
export const WsPlayerJoinedSchema = z.object({ type: z.literal('PLAYER_JOINED'), player: PlayerSchema })
export const WsPlayerMovedSchema = z.object({ type: z.literal('PLAYER_MOVED'), userId: z.string(), x: z.number(), y: z.number(), direction: z.enum(['up', 'down', 'left', 'right']) })
export const WsPlayerStoppedSchema = z.object({ type: z.literal('PLAYER_STOPPED'), userId: z.string() })
export const WsPlayerLeftSchema = z.object({ type: z.literal('PLAYER_LEFT'), userId: z.string() })
export const WsErrorSchema = z.object({ type: z.literal('ERROR'), code: z.string(), message: z.string() })
export const ServerMessageSchema = z.discriminatedUnion('type', [WsRoomStateSchema, WsPlayerJoinedSchema, WsPlayerMovedSchema, WsPlayerStoppedSchema, WsPlayerLeftSchema, WsErrorSchema])

export type Player = z.infer<typeof PlayerSchema>
export type ClientMessage = z.infer<typeof ClientMessageSchema>
export type ServerMessage = z.infer<typeof ServerMessageSchema>
export type WsRoomState = z.infer<typeof WsRoomStateSchema>
