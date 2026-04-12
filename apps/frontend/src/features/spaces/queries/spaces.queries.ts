import { apiClient } from '@/lib/api/client'
import { MapElement, Space, SpaceWithElements } from '@metaspace/shared'

export const spacesQueries = {
  list: () => ({
    queryKey: ['spaces'],
    queryFn: () => apiClient.get<Space[]>('/spaces').then(r => r.data),
  }),
  bySlug: (slug: string) => ({
    queryKey: ['spaces', slug],
    queryFn: () => apiClient.get<SpaceWithElements>(`/spaces/${slug}`).then(r => r.data),
    enabled: !!slug,
  }),
  elements: (spaceId: string) => ({
    queryKey: ['spaces', spaceId, 'elements'],
    queryFn: () =>
      apiClient.get<MapElement[]>(`/spaces/${spaceId}/elements`).then(r => r.data),
    enabled: !!spaceId,
  }),
}
