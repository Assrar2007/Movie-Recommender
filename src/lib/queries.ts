import {
  useInfiniteQuery,
  useQuery,
  type UseInfiniteQueryResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { tmdb, TmdbError, type ListCategory } from './tmdb'
import type {
  DiscoverFilters,
  Genre,
  Language,
  MovieDetails,
  MovieSummary,
  Paginated,
  PersonDetails,
} from '@/types/tmdb'

/** Centralised keys so caches invalidate predictably and never collide. */
export const queryKeys = {
  list: (category: ListCategory, page: number) => ['list', category, page] as const,
  listInfinite: (category: ListCategory) => ['list-infinite', category] as const,
  trending: (window: 'day' | 'week') => ['trending', window] as const,
  search: (query: string) => ['search', query] as const,
  discover: (filters: DiscoverFilters) => ['discover', filters] as const,
  details: (id: number) => ['movie', id] as const,
  recommendations: (id: number) => ['recommendations', id] as const,
  person: (id: number) => ['person', id] as const,
  genres: () => ['genres'] as const,
  languages: () => ['languages'] as const,
}

/** TMDB caps paging at 500 regardless of total_pages. */
const MAX_PAGE = 500

function nextPage(last: Paginated<MovieSummary>): number | undefined {
  if (last.page >= Math.min(last.total_pages, MAX_PAGE)) return undefined
  return last.page + 1
}

/** Reference data changes rarely — keep it for the whole session. */
const STATIC_OPTIONS = { staleTime: 24 * 60 * 60 * 1000, gcTime: 24 * 60 * 60 * 1000 } as const

export function useGenres(): UseQueryResult<Genre[], TmdbError> {
  return useQuery({
    queryKey: queryKeys.genres(),
    queryFn: ({ signal }) => tmdb.genres(signal).then((d) => d.genres),
    ...STATIC_OPTIONS,
  })
}

export function useLanguages(): UseQueryResult<Language[], TmdbError> {
  return useQuery({
    queryKey: queryKeys.languages(),
    queryFn: ({ signal }) => tmdb.languages(signal),
    select: (languages) =>
      [...languages].sort((a, b) => a.english_name.localeCompare(b.english_name)),
    ...STATIC_OPTIONS,
  })
}

export function useMovieList(
  category: ListCategory,
  page = 1,
): UseQueryResult<Paginated<MovieSummary>, TmdbError> {
  return useQuery({
    queryKey: queryKeys.list(category, page),
    queryFn: ({ signal }) => tmdb.list(category, page, signal),
  })
}

export function useTrending(
  window: 'day' | 'week' = 'week',
): UseQueryResult<Paginated<MovieSummary>, TmdbError> {
  return useQuery({
    queryKey: queryKeys.trending(window),
    queryFn: ({ signal }) => tmdb.trending(window, 1, signal),
  })
}

export function useInfiniteList(
  category: ListCategory,
): UseInfiniteQueryResult<{ pages: Paginated<MovieSummary>[] }, TmdbError> {
  return useInfiniteQuery({
    queryKey: queryKeys.listInfinite(category),
    queryFn: ({ pageParam, signal }) => tmdb.list(category, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: nextPage,
  })
}

export function useSearch(query: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.search(query),
    queryFn: ({ pageParam, signal }) => tmdb.search(query, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    enabled: enabled && query.trim().length > 0,
    // Keep the previous results on screen while the next query loads, so the
    // grid does not flash empty on every keystroke.
    placeholderData: (previous) => previous,
  })
}

export function useDiscover(filters: DiscoverFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.discover(filters),
    queryFn: ({ pageParam, signal }) => tmdb.discover(filters, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    enabled,
    placeholderData: (previous) => previous,
  })
}

export function useMovieDetails(id: number): UseQueryResult<MovieDetails, TmdbError> {
  return useQuery({
    queryKey: queryKeys.details(id),
    queryFn: ({ signal }) => tmdb.details(id, signal),
    enabled: Number.isFinite(id) && id > 0,
    staleTime: 60 * 60 * 1000,
  })
}

export function usePerson(id: number): UseQueryResult<PersonDetails, TmdbError> {
  return useQuery({
    queryKey: queryKeys.person(id),
    queryFn: ({ signal }) => tmdb.person(id, signal),
    enabled: Number.isFinite(id) && id > 0,
    staleTime: 60 * 60 * 1000,
  })
}

/** Flatten infinite-query pages into one de-duplicated list. */
export function flattenPages(
  data: { pages: Paginated<MovieSummary>[] } | undefined,
): MovieSummary[] {
  if (!data) return []
  const seen = new Set<number>()
  const out: MovieSummary[] = []
  for (const page of data.pages) {
    for (const movie of page.results) {
      if (seen.has(movie.id)) continue
      seen.add(movie.id)
      out.push(movie)
    }
  }
  return out
}
