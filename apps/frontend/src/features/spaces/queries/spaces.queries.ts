import { apiClient } from '@/lib/api/client'
import { Space } from '@metaspace/shared'

export const spacesQueries = {
  list: () => ({
    queryKey: ['spaces'],
    queryFn: () => apiClient.get<Space[]>('/spaces').then(r => r.data),
  }),
}
