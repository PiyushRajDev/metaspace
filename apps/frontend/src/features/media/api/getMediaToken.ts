import { MediaTokenResponse, MediaTokenResponseSchema } from '@metaspace/shared'
import { apiClient } from '@/lib/api/client'

export async function getMediaToken(spaceId: string): Promise<MediaTokenResponse> {
  const response = await apiClient.post('/media/token', { spaceId })
  const parsed = MediaTokenResponseSchema.safeParse(response.data)

  if (!parsed.success) {
    throw new Error('Invalid media token response')
  }

  return parsed.data
}
