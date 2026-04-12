import { Skeleton } from '@/components/ui/Skeleton'

export function SpaceSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
      <Skeleton className="mb-3 h-28 w-full" />
      <Skeleton className="mb-2 h-4 w-3/4" />
      <Skeleton className="h-3 w-1/3" />
    </div>
  )
}
