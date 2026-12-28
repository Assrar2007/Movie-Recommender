import { QueryClient } from '@tanstack/react-query'
import { TmdbError } from './tmdb'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // TMDB data is not real-time; a generous stale window removes most
      // refetches while keeping the UI from showing day-old lists.
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        // The client already retries transient failures with backoff; retrying
        // a rejected credential or a missing title just wastes quota.
        if (error instanceof TmdbError && !error.retryable) return false
        return failureCount < 1
      },
    },
  },
})
