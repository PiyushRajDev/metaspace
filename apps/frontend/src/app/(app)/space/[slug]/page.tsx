'use client'

import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { GameCanvas } from '@/features/game/components/GameCanvas'
import { GameHUD } from '@/features/game/components/GameHUD'
import { MiniMap } from '@/features/game/components/MiniMap'
import { ConnectionStatus } from '@/features/game/components/ConnectionStatus'
import { spacesQueries } from '@/features/spaces/queries/spaces.queries'
import { useGameStore } from '@/features/game/store/gameStore'

export default function SpacePage({ params }: { params: { slug: string } }) {
  const { data: space, isLoading, isError } = useQuery(spacesQueries.bySlug(params.slug))

  // Populate store so MiniMap can compute scale factors
  useEffect(() => {
    if (space) {
      useGameStore.getState().setSpace({
        id: space.id,
        name: space.name,
        width: space.width,
        height: space.height,
      })
    }
  }, [space])

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
      </div>
    )
  }

  if (isError || !space) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2">
        <p className="text-sm font-medium text-gray-700">Space not found</p>
        <a href="/dashboard" className="text-xs text-violet-600 hover:underline">
          Back to Dashboard
        </a>
      </div>
    )
  }

  return (
    <div className="relative h-full overflow-hidden">
      <GameCanvas spaceId={space.id} spaceWidth={space.width} spaceHeight={space.height} />
      <GameHUD spaceName={space.name} />
      <MiniMap />
      <ConnectionStatus />
    </div>
  )
}
