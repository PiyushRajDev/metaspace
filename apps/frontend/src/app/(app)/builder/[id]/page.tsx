'use client'
import { useEffect } from 'react'
import { useBuilderStore } from '@/features/builder/store/builderStore'
import { useBuilderState } from '@/features/builder/hooks/useBuilderState'
import { BuilderToolbar } from '@/features/builder/components/BuilderToolbar'
import { ElementPalette } from '@/features/builder/components/ElementPalette'
import { BuilderCanvas } from '@/features/builder/components/BuilderCanvas'

export default function BuilderPage({ params }: { params: { id: string } }) {
  const spaceId = params.id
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
      <div className="flex h-full items-center justify-center text-gray-400">
        Loading space…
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
