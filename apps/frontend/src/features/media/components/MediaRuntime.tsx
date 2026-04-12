'use client'

import { useMediaSession } from '../useMediaSession'
import { RemoteVideoLayer } from './RemoteVideoLayer'

interface Props {
  spaceId: string
}

export function MediaRuntime({ spaceId }: Props) {
  useMediaSession(spaceId)
  return <RemoteVideoLayer />
}
