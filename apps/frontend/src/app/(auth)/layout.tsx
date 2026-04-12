export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-950">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-200 dark:bg-gray-900 dark:ring-gray-700">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
            <span className="text-lg font-bold text-white">M</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Metaspace</h1>
        </div>
        {children}
      </div>
    </div>
  )
}
