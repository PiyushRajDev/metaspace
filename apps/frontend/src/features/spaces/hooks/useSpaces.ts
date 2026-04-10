import { useQuery } from '@tanstack/react-query'
import { spacesQueries } from '../queries/spaces.queries'

export function useSpaces() {
  return useQuery(spacesQueries.list())
}
