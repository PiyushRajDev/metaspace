'use client'

import { useEffect, useRef } from 'react'
import { livekitClient } from '../livekitClient'
import { useMediaStore } from '../store/mediaStore'

interface RemoteVideoTileProps {
  userId: string
  trackSid: string
}

function RemoteVideoTile({ userId, trackSid }: RemoteVideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const element = videoRef.current
    const track = livekitClient.getRemoteVideoTrack(trackSid)
    if (!element || !track) return

    track.attach(element)
    return () => {
      track.detach(element)
    }
  }, [trackSid])

  return (
    <div className="overflow-hidden rounded-lg border border-black/20 bg-black/50 shadow-lg">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="h-24 w-40 bg-black object-cover"
      />
      <div className="px-2 py-1 text-xs text-white/90">{userId}</div>
    </div>
  )
}

export function RemoteVideoLayer() {
  const remoteVideos = useMediaStore((s) => s.remoteVideos)

  if (remoteVideos.length === 0) return null

  return (
    <div className="pointer-events-none absolute bottom-4 right-4 z-30 flex max-h-[40vh] flex-col gap-2 overflow-y-auto">
      {remoteVideos.map((video) => (
        <RemoteVideoTile
          key={video.trackSid}
          userId={video.userId}
          trackSid={video.trackSid}
        />
      ))}
    </div>
  )
}
