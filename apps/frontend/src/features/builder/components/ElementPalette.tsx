'use client'
import { ElementType } from '@metaspace/shared'
import { useBuilderStore } from '../store/builderStore'

const CATEGORIES = [
  {
    label: 'Walls',
    items: [{ type: 'wall' as ElementType, emoji: '🧱', title: 'Wall' }],
  },
  {
    label: 'Floors',
    items: [{ type: 'floor' as ElementType, emoji: '⬜', title: 'Floor' }],
  },
  {
    label: 'Furniture',
    items: [
      { type: 'desk' as ElementType, emoji: '🖥️', title: 'Desk' },
      { type: 'chair' as ElementType, emoji: '🪑', title: 'Chair' },
    ],
  },
  {
    label: 'Nature',
    items: [{ type: 'plant' as ElementType, emoji: '🌿', title: 'Plant' }],
  },
  {
    label: 'Doors',
    items: [
      { type: 'door' as ElementType, emoji: '🚪', title: 'Door' },
      { type: 'window' as ElementType, emoji: '🪟', title: 'Window' },
    ],
  },
]

export function ElementPalette() {
  const { selectedType, selectType } = useBuilderStore()

  return (
    <aside className="flex w-[72px] shrink-0 flex-col gap-4 overflow-y-auto border-r border-gray-200 bg-white py-4 dark:border-gray-700 dark:bg-gray-900">
      {CATEGORIES.map((cat) => (
        <div key={cat.label} className="flex flex-col items-center gap-1">
          <span className="px-1 text-center text-[9px] font-medium uppercase leading-tight tracking-wide text-gray-400 dark:text-gray-500">
            {cat.label}
          </span>
          {cat.items.map(({ type, emoji, title }) => {
            const isSelected = selectedType === type
            return (
              <button
                key={type}
                title={title}
                onClick={() => selectType(isSelected ? null : type)}
                className={[
                  'flex h-11 w-11 flex-col items-center justify-center rounded-lg text-xl transition-colors',
                  isSelected
                    ? 'bg-violet-100 ring-2 ring-violet-500 dark:bg-violet-900/50'
                    : 'text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800',
                ].join(' ')}
              >
                {emoji}
              </button>
            )
          })}
        </div>
      ))}
    </aside>
  )
}
