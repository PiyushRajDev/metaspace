'use client'
import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Space } from '@metaspace/shared'
import { Button } from '@/components/ui/Button'
import { DeleteConfirmModal } from './DeleteConfirmModal'

interface SpaceCardProps { space: Space }

export function SpaceCard({ space }: SpaceCardProps) {
  const [showDelete, setShowDelete] = useState(false)

  return (
    <>
      <motion.div
        whileHover={{ y: -2 }}
        className="group relative rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
      >
        <div className="mb-3 h-28 w-full rounded-lg bg-gradient-to-br from-violet-100 to-purple-50 flex items-center justify-center overflow-hidden dark:from-violet-900/40 dark:to-purple-900/40">
          {space.thumbnail
            ? <img src={space.thumbnail} alt={space.name} className="h-full w-full object-cover" />
            : <span className="text-3xl font-bold text-violet-300">{space.name[0]?.toUpperCase()}</span>
          }
        </div>
        <h3 className="mb-1 font-semibold text-gray-900 truncate dark:text-gray-100">{space.name}</h3>
        <p className="text-xs text-gray-400 dark:text-gray-500">{space.width}×{space.height} tiles</p>
        <div className="absolute inset-x-4 bottom-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Link href={`/space/${space.slug}`} className="flex-1">
            <Button size="sm" className="w-full">Enter</Button>
          </Link>
          <Link href={`/builder/${space.id}`}>
            <Button size="sm" variant="secondary">Edit</Button>
          </Link>
          <Button size="sm" variant="ghost" onClick={() => setShowDelete(true)}>
            <svg className="h-4 w-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </Button>
        </div>
      </motion.div>
      <DeleteConfirmModal open={showDelete} onClose={() => setShowDelete(false)} space={space} />
    </>
  )
}
