import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MovieGrid } from '@/components/MovieGrid'
import { LoadMore } from '@/components/LoadMore'
import { EmptyState, ErrorState, GridSkeleton, NoResults } from '@/components/States'
import { flattenPages, useGenres, useSearch } from '@/lib/queries'
import { useDocumentTitle } from '@/lib/hooks'

type SortMode = 'relevance' | 'rating' | 'newest' | 'oldest'

const SORTS: { value: SortMode; label: string }[] = [
  { value: 'relevance', label: 'Best match' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
]

export default function Search() {
  const [params, setParams] = useSearchParams()
  const query = (params.get('q') ?? '').trim()
  const sort = (params.get('sort') as SortMode) || 'relevance'
  const genreFilter = Number(params.get('genre')) || 0
  const genres = useGenres()

  useDocumentTitle(query ? `“${query}” · CineSuggest` : 'Search · CineSuggest')

  const search = useSearch(query, query.length > 0)
  const raw = flattenPages(search.data)

  // TMDB's /search/movie has no sort parameter, so refinement happens over the
  // pages already fetched. The UI says so rather than implying a server sort.
  const results = useMemo(() => {
    const filtered = genreFilter ? raw.filter((m) => m.genre_ids?.includes(genreFilter)) : raw
    if (sort === 'relevance') return filtered
    const copy = [...filtered]
    if (sort === 'rating') copy.sort((a, b) => b.vote_average - a.vote_average)
    if (sort === 'newest') copy.sort((a, b) => (b.release_date ?? '').localeCompare(a.release_date ?? ''))
    if (sort === 'oldest') copy.sort((a, b) => (a.release_date ?? '').localeCompare(b.release_date ?? ''))
    return copy
  }, [raw, sort, genreFilter])

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  // Genres actually present in the results — no dead filter options.
  const availableGenres = useMemo(() => {
    const ids = new Set<number>()
    for (const movie of raw) for (const id of movie.genre_ids ?? []) ids.add(id)
    return (genres.data ?? []).filter((g) => ids.has(g.id))
  }, [raw, genres.data])

  if (!query) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
        <EmptyState
          title="Search TMDB"
          body="Type a title in the search box above, or browse by genre, year and rating instead."
          action={
            <Link
              to="/browse"
              className="rounded-full bg-amber-glow px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-amber-deep"
            >
              Browse with filters
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-7">
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">
          Results for <span className="text-amber-glow">“{query}”</span>
        </h1>
        {search.isSuccess ? (
          <p className="mt-2 text-sm text-ink-400">
            {(search.data?.pages[0]?.total_results ?? 0).toLocaleString()} titles on TMDB
          </p>
        ) : null}
      </header>

      {raw.length > 0 ? (
        <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-ink-800 bg-ink-900/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <label htmlFor="search-sort" className="text-xs font-semibold uppercase tracking-wider text-ink-400">
              Order
            </label>
            <select
              id="search-sort"
              value={sort}
              onChange={(e) => setParam('sort', e.target.value === 'relevance' ? '' : e.target.value)}
              className="rounded-lg border border-ink-700 bg-ink-900 px-3 py-1.5 text-sm text-ink-100 focus:border-amber-glow/60 focus:outline-none"
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {availableGenres.length > 1 ? (
            <div className="flex items-center gap-2">
              <label htmlFor="search-genre" className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                Genre
              </label>
              <select
                id="search-genre"
                value={genreFilter || ''}
                onChange={(e) => setParam('genre', e.target.value)}
                className="rounded-lg border border-ink-700 bg-ink-900 px-3 py-1.5 text-sm text-ink-100 focus:border-amber-glow/60 focus:outline-none"
              >
                <option value="">All genres</option>
                {availableGenres.map((genre) => (
                  <option key={genre.id} value={genre.id}>
                    {genre.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {sort !== 'relevance' || genreFilter ? (
            <p className="text-xs text-ink-500">
              Applied to the {raw.length} results loaded so far — TMDB&rsquo;s search endpoint
              returns one fixed relevance order.
            </p>
          ) : null}
        </div>
      ) : null}

      {search.isLoading ? (
        <GridSkeleton count={18} />
      ) : search.isError ? (
        <ErrorState error={search.error} onRetry={() => void search.refetch()} />
      ) : results.length === 0 ? (
        <NoResults
          query={query}
          action={
            genreFilter ? (
              <button
                type="button"
                onClick={() => setParam('genre', '')}
                className="rounded-full bg-amber-glow px-5 py-2.5 text-sm font-semibold text-ink-950"
              >
                Clear genre filter
              </button>
            ) : (
              <Link
                to="/browse"
                className="rounded-full bg-amber-glow px-5 py-2.5 text-sm font-semibold text-ink-950"
              >
                Browse by filters instead
              </Link>
            )
          }
        />
      ) : (
        <>
          <MovieGrid movies={results} label={`Search results for ${query}`} />
          <LoadMore
            hasNextPage={Boolean(search.hasNextPage)}
            isFetchingNextPage={search.isFetchingNextPage}
            fetchNextPage={() => void search.fetchNextPage()}
            loadedPages={search.data?.pages.length ?? 0}
            loadedCount={results.length}
            totalResults={search.data?.pages[0]?.total_results}
          />
        </>
      )}
    </div>
  )
}
