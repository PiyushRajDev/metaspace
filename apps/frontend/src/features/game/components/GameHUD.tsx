'use client'

import { useRouter } from 'next/navigation'
import { getAvatarDataUri } from '@/lib/avatar'
import { gameSocket } from '@/lib/ws/gameSocket'
import { useGameStore } from '../store/gameStore'
import { livekitClient } from '@/features/media/livekitClient'
import { useMediaStore } from '@/features/media/store/mediaStore'

interface Props {
  spaceName: string
}

const MAX_AVATARS = 4

export function GameHUD({ spaceName }: Props) {
  const router = useRouter()
  const players = useGameStore((s) => s.players)
  const micEnabled = useMediaStore((s) => s.micEnabled)
  const cameraEnabled = useMediaStore((s) => s.cameraEnabled)
  const mediaConnectionState = useMediaStore((s) => s.connectionState)
  const mediaError = useMediaStore((s) => s.permissionError)

  const handleLeave = () => {
    gameSocket.sendLeave()
    router.push('/dashboard')
  }

  const handleToggleMic = () => {
    void livekitClient.setMicEnabled(!micEnabled)
  }

  const handleToggleCamera = () => {
    void livekitClient.setCameraEnabled(!cameraEnabled)
  }

  const shown = players.slice(0, MAX_AVATARS)
  const overflow = players.length - MAX_AVATARS

  const mediaConnected = mediaConnectionState === 'connected'
  const mediaLabel = mediaConnected
    ? 'Media connected'
    : mediaConnectionState === 'connecting'
      ? 'Media connecting'
      : mediaConnectionState === 'reconnecting'
        ? 'Media reconnecting'
        : mediaConnectionState === 'failed'
          ? 'Media failed'
          : 'Media offline'

  return (
    <div className="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/40 bg-white/85 px-4 py-2 shadow-xl shadow-slate-900/10 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-900/85 dark:shadow-black/40">
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">{spaceName}</span>

      <div className="flex items-center">
        {shown.map((p, i) => (
          <div
            key={p.userId}
            title={p.username}
            style={{ marginLeft: i === 0 ? 0 : -8, zIndex: shown.length - i }}
            className="relative h-6 w-6 overflow-hidden rounded-full ring-2 ring-white dark:ring-gray-900"
          >
            <img
              src={getAvatarDataUri(p.avatarSeed)}
              alt={p.username}
              className="h-full w-full object-cover"
            />
          </div>
        ))}
        {overflow > 0 && (
          <div
            style={{ marginLeft: -8 }}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-200 text-[10px] font-semibold text-gray-600 ring-2 ring-white dark:bg-gray-700 dark:text-gray-300 dark:ring-gray-900"
          >
            +{overflow}
          </div>
        )}
      </div>

      <span className="text-xs text-gray-500 dark:text-gray-400">
        {players.length} {players.length === 1 ? 'player' : 'players'}
      </span>
      <span
        title={mediaError ?? undefined}
        className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400"
      >
        <span className={`h-2 w-2 rounded-full ${mediaConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
        {mediaLabel}
      </span>
      <button
        onClick={handleToggleMic}
        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
          micEnabled
            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
            : 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-200 dark:hover:bg-red-900/60'
        }`}
      >
        {micEnabled ? 'Mic on' : 'Mic off'}
      </button>
      <button
        onClick={handleToggleCamera}
        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
          cameraEnabled
            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
        }`}
      >
        {cameraEnabled ? 'Cam on' : 'Cam off'}
      </button>
      <button
        onClick={handleLeave}
        className="ml-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
      >
        Leave
      </button>
    </div>
  )
}
