'use client'
import { useBuilderStore } from '../store/builderStore'

interface BuilderToolbarProps {
  spaceName: string
  isSaving: boolean
  onSave: () => void
}

export function BuilderToolbar({ spaceName, isSaving, onSave }: BuilderToolbarProps) {
  const { historyIndex, history, zoom, undo, redo } = useBuilderStore()
  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-900">
      <a
        href="/dashboard"
        className="mr-2 flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-300"
        title="Back to dashboard"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </a>

      <span className="max-w-[180px] truncate font-semibold text-gray-900 dark:text-gray-100">{spaceName}</span>

      <div className="flex-1" />

      <button
        onClick={undo}
        disabled={!canUndo}
        title="Undo (Ctrl+Z)"
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors disabled:cursor-not-allowed disabled:opacity-30 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 010 16H3" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10l4-4M3 10l4 4" />
        </svg>
      </button>
      <button
        onClick={redo}
        disabled={!canRedo}
        title="Redo (Ctrl+Y)"
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors disabled:cursor-not-allowed disabled:opacity-30 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10H11a8 8 0 000 16h10" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10l-4-4M21 10l-4 4" />
        </svg>
      </button>

      <span className="w-12 text-center text-sm tabular-nums text-gray-500 dark:text-gray-400">
        {Math.round(zoom * 100)}%
      </span>

      <button
        onClick={onSave}
        disabled={isSaving}
        className="rounded-lg bg-violet-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSaving ? 'Saving…' : 'Save'}
      </button>
    </header>
  )
}
