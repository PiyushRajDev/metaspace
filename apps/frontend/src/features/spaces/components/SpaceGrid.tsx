'use client'
import { useState } from 'react'
import { useSpaces } from '../hooks/useSpaces'
import { SpaceCard } from './SpaceCard'
import { SpaceSkeleton } from './SpaceSkeleton'
import { EmptyState } from './EmptyState'
import { CreateSpaceModal } from './CreateSpaceModal'
import { Button } from '@/components/ui/Button'

export function SpaceGrid() {
  const { data: spaces, isLoading } = useSpaces()
  const [showCreate, setShowCreate] = useState(false)

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">My Spaces</h1>
        <Button onClick={() => setShowCreate(true)}>+ New Space</Button>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <SpaceSkeleton key={i} />)}
        </div>
      ) : !spaces?.length ? (
        <EmptyState onCreateClick={() => setShowCreate(true)} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {spaces.map((space) => <SpaceCard key={space.id} space={space} />)}
        </div>
      )}
      <CreateSpaceModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  )
}
