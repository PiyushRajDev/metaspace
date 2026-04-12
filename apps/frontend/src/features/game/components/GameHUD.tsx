'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { gameSocket } from '@/lib/ws/gameSocket'
import { useGameStore } from '../store/gameStore'

interface Props {
  spaceName: string
}

export function GameHUD({ spaceName }: Props) {
  const router = useRouter()
  const playerCount = useGameStore((s) => s.players.length)
  const [showHint, setShowHint] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 5000)
    return () => clearTimeout(timer)
  }, [])

  const handleLeave = () => {
    gameSocket.sendLeave()
    router.push('/dashboard')
  }

  return (
    <>
      <div className="absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-3 rounded-full bg-white/90 px-4 py-2 shadow-md backdrop-blur-sm dark:bg-gray-900/90 dark:shadow-black/40">
        <span className="h-2 w-2 rounded-full bg-green-500" />
        <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">{spaceName}</span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {playerCount} {playerCount === 1 ? 'player' : 'players'}
        </span>
        <button
          onClick={handleLeave}
          className="ml-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
        >
          Leave
        </button>
      </div>

      {showHint && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-black/60 px-4 py-2 text-xs text-white backdrop-blur-sm">
          Use <kbd className="rounded bg-white/20 px-1">WASD</kbd> or arrow keys to move
        </div>
      )}
    </>
  )
}
