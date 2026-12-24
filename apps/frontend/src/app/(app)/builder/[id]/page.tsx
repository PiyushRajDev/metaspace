'use client'
import { use, useEffect } from 'react'
import { useBuilderStore } from '@/features/builder/store/builderStore'
import { useBuilderState } from '@/features/builder/hooks/useBuilderState'
import { BuilderToolbar } from '@/features/builder/components/BuilderToolbar'
import { ElementPalette } from '@/features/builder/components/ElementPalette'
import { BuilderCanvas } from '@/features/builder/components/BuilderCanvas'

export default function BuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const spaceId = use(params).id
  const { space, isLoading, isError, isSaving, save } = useBuilderState(spaceId)
  const { undo, redo } = useBuilderStore()

  // Global keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      const ctrl = e.ctrlKey || e.metaKey
      if (!ctrl) return
      if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
      if (e.key === 'y')                 { e.preventDefault(); redo() }
      if (e.key === 'z' && e.shiftKey)   { e.preventDefault(); redo() }
      if (e.key === 's')                 { e.preventDefault(); save() }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [undo, redo, save])

  if (isLoading) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <div className="flex h-12 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-900">
          <div className="h-7 w-7 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700" />
          <div className="h-4 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
          <div className="flex-1" />
          <div className="h-7 w-7 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700" />
          <div className="h-7 w-7 animate-pulse rounded-md bg-gray-200 dark:bg-gray-700" />
          <div className="h-7 w-20 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700" />
        </div>
        <div className="flex flex-1 overflow-hidden">
          <div className="flex w-[72px] shrink-0 flex-col gap-4 border-r border-gray-200 bg-white py-4 dark:border-gray-700 dark:bg-gray-900">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="mx-auto h-11 w-11 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700" />
            ))}
          </div>
          <div className="flex-1 animate-pulse bg-gray-100 dark:bg-gray-800" />
        </div>
      </div>
    )
  }

  if (isError || !space) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-gray-500">
        <p className="font-medium">Space not found.</p>
        <a href="/dashboard" className="text-sm text-violet-600 hover:underline">
          Back to dashboard
        </a>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <BuilderToolbar spaceName={space.name} isSaving={isSaving} onSave={save} />
      <div className="flex flex-1 overflow-hidden">
        <ElementPalette />
        <BuilderCanvas
          spaceId={space.id}
          spaceWidth={space.width}
          spaceHeight={space.height}
        />
      </div>
    </div>
  )
}
