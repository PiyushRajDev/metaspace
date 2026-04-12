'use client'

import { useGameStore } from '../store/gameStore'

export function ConnectionStatus() {
  const connectionState = useGameStore(s => s.connectionState)
  const reconnectAttempt = useGameStore(s => s.reconnectAttempt)

  if (connectionState === 'connected' || connectionState === 'idle') return null

  if (connectionState === 'failed') {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm">
        <div className="rounded-xl bg-white p-6 shadow-xl text-center max-w-xs">
          <p className="text-sm font-semibold text-red-600 mb-1">Connection failed</p>
          <p className="text-xs text-gray-500 mb-4">Could not reach the server after multiple attempts.</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const message = connectionState === 'disconnected'
    ? `Reconnecting… (attempt ${reconnectAttempt}/5)`
    : 'Connecting…'

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/30 border-t-white" />
        <p className="text-sm font-medium text-white">{message}</p>
      </div>
    </div>
  )
}
