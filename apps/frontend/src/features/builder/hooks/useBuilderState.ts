import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MapElementInput } from '@metaspace/shared'
import { spacesQueries } from '@/features/spaces/queries/spaces.queries'
import { useSpaces } from '@/features/spaces/hooks/useSpaces'
import { useBuilderStore } from '../store/builderStore'
import { useSaveElements } from './useSaveElements'

export function useBuilderState(spaceId: string) {
  const { data: spaces, isLoading: spacesLoading } = useSpaces()
  const { data: elements, isSuccess: elementsLoaded } = useQuery(
    spacesQueries.elements(spaceId),
  )

  const space = spaces?.find((s) => s.id === spaceId)
  const { loadElements, reset } = useBuilderStore()
  const saveElementsMutation = useSaveElements(spaceId)

  // Reset store when mounting/switching spaces, then load once on first success
  useEffect(() => {
    reset()
  }, [spaceId]) // eslint-disable-line react-hooks/exhaustive-deps

  const hasLoaded = useRef(false)
  useEffect(() => {
    if (elementsLoaded && elements && !hasLoaded.current) {
      hasLoaded.current = true
      loadElements(elements)
    }
  }, [elementsLoaded]) // intentionally exclude elements — load once, never overwrite unsaved edits
  // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const { placedElements } = useBuilderStore.getState()
    const inputs: MapElementInput[] = placedElements.map(
      ({ type, x, y, width, height, metadata }) => ({
        type,
        x,
        y,
        width,
        height,
        ...(metadata !== undefined && { metadata }),
      }),
    )
    saveElementsMutation.mutate(inputs)
  }

  return {
    space,
    isLoading: spacesLoading || !elementsLoaded,
    isError: !spacesLoading && spaces !== undefined && !space,
    isSaving: saveElementsMutation.isPending,
    save,
  }
}
