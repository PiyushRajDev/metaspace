'use client'

import { useEffect } from 'react'
import { getMediaToken } from './api/getMediaToken'
import { livekitClient } from './livekitClient'
import { useMediaStore } from './store/mediaStore'

export function useMediaSession(spaceId: string): void {
  useEffect(() => {
    let active = true

    const bootstrap = async () => {
      useMediaStore.getState().setConnectionState('connecting')

      try {
        const tokenResult = await getMediaToken(spaceId)
        if (!active) return
        await livekitClient.connect(tokenResult)
      } catch (err: unknown) {
        if (!active) return
        const message = err instanceof Error ? err.message : 'Unable to start media session.'
        useMediaStore.getState().setPermissionError(message)
        useMediaStore.getState().setConnectionState('failed')
      }
    }

    bootstrap()

    return () => {
      active = false
      void livekitClient.disconnect()
      useMediaStore.getState().reset()
    }
  }, [spaceId])
}
