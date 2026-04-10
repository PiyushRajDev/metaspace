'use client'

export default function BuilderPage({ params }: { params: { id: string } }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-violet-100">
        <svg className="h-10 w-10 text-violet-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      </div>
      <h1 className="text-2xl font-bold text-gray-900">Space Builder</h1>
      <p className="text-gray-500">The drag-and-drop map editor is coming in Phase 2.</p>
      <a href="/dashboard" className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors">
        Back to Dashboard
      </a>
    </div>
  )
}
