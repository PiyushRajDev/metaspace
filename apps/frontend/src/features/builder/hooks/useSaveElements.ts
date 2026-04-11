import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { apiClient } from '@/lib/api/client'
import { MapElement, MapElementInput } from '@metaspace/shared'
import { useBuilderStore } from '../store/builderStore'

export function useSaveElements(spaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (elements: MapElementInput[]) =>
      apiClient
        .put<MapElement[]>(`/spaces/${spaceId}/elements`, { elements })
        .then((r) => r.data),

    onSuccess: (savedElements) => {
      // Update React Query cache so a subsequent refetch won't overwrite
      queryClient.setQueryData(['spaces', spaceId, 'elements'], savedElements)
      // Replace temp IDs with server-assigned IDs
      useBuilderStore.getState().loadElements(savedElements)
      toast.success('Map saved')
    },

    onError: () => {
      toast.error('Failed to save map')
    },
  })
}
