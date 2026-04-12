import { MediaTokenRequest, MediaTokenResponse } from '@metaspace/shared'
import { AccessToken } from 'livekit-server-sdk'
import { config } from '../config.js'
import { prisma } from '../db.js'

export async function createToken(userId: string, input: MediaTokenRequest): Promise<MediaTokenResponse> {
  const space = await prisma.space.findUnique({
    where: { id: input.spaceId },
    select: { id: true },
  })

  if (!space) {
    throw Object.assign(new Error('Space not found'), { status: 404 })
  }

  const accessToken = new AccessToken(config.LIVEKIT_API_KEY, config.LIVEKIT_API_SECRET, {
    identity: userId,
  })

  accessToken.addGrant({
    roomJoin: true,
    room: input.spaceId,
    canPublish: true,
    canSubscribe: true,
  })

  return {
    token: await accessToken.toJwt(),
    url: config.LIVEKIT_WS_URL,
  }
}
