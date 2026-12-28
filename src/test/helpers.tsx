import type { ReactElement, ReactNode } from 'react'
import { render, type RenderOptions } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LibraryProvider } from '@/context/LibraryProvider'
import type { MovieSummary } from '@/types/tmdb'

/** Renders a component inside the providers the real app supplies. */
export function renderWithProviders(ui: ReactElement, options?: RenderOptions) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: Infinity } },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <LibraryProvider>
          <MemoryRouter>{children}</MemoryRouter>
        </LibraryProvider>
      </QueryClientProvider>
    )
  }

  return { queryClient, ...render(ui, { wrapper: Wrapper, ...options }) }
}

export function makeMovie(overrides: Partial<MovieSummary> = {}): MovieSummary {
  return {
    id: 603,
    title: 'The Matrix',
    overview: 'A hacker learns the truth about his reality.',
    poster_path: '/matrix.jpg',
    backdrop_path: '/matrix-wide.jpg',
    release_date: '1999-03-30',
    vote_average: 8.2,
    vote_count: 24000,
    genre_ids: [28, 878],
    ...overrides,
  }
}
