import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { apiClient } from '@/lib/api/client'
import { CreateSpaceInput, Space } from '@metaspace/shared'

export function useCreateSpace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateSpaceInput) =>
      apiClient.post<Space>('/spaces', input).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spaces'] })
      toast.success('Space created!')
    },
    onError: () => toast.error('Failed to create space'),
  })
}
