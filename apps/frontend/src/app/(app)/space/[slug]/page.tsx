'use client'

import { use, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { GameShell } from '@/features/game/components/GameShell'
import { spacesQueries } from '@/features/spaces/queries/spaces.queries'
import { useGameStore } from '@/features/game/store/gameStore'

export default function SpacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { data: space, isLoading, isError } = useQuery(spacesQueries.bySlug(slug))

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
    <GameShell
      spaceId={space.id}
      spaceName={space.name}
      spaceWidth={space.width}
      spaceHeight={space.height}
      initialElements={space.elements}
    />
  )
}
