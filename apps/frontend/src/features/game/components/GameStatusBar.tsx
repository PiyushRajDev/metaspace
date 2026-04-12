'use client'

import { useEffect, useState } from 'react'
import { useGameStore } from '../store/gameStore'

export function GameStatusBar() {
  const statusMessage = useGameStore((s) => s.statusMessage)
  const showMovementHint = useGameStore((s) => s.showMovementHint)
  const setStatusMessage = useGameStore((s) => s.setStatusMessage)
  const [showHint, setShowHint] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 7000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!statusMessage) return
    const timer = setTimeout(() => setStatusMessage(null), 2400)
    return () => clearTimeout(timer)
  }, [setStatusMessage, statusMessage])

  if (!showMovementHint && !statusMessage) return null

  return (
    <div className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
      {statusMessage && (
        <div className="rounded-lg border border-emerald-300/40 bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-100 backdrop-blur-sm">
          {statusMessage}
        </div>
      )}
      {showMovementHint && showHint && (
        <div className="rounded-lg bg-black/60 px-4 py-2 text-xs text-white backdrop-blur-sm">
          Use <kbd className="rounded bg-white/20 px-1">WASD</kbd> or arrow keys to move
        </div>
      )}
    </div>
  )
}
