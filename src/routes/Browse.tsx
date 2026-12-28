import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterPanel } from '@/components/FilterPanel'
import { MovieGrid } from '@/components/MovieGrid'
import { LoadMore } from '@/components/LoadMore'
import { EmptyState, ErrorState, GridSkeleton } from '@/components/States'
import { FilterIcon } from '@/components/Icon'
import { flattenPages, useDiscover, useInfiniteList, useGenres } from '@/lib/queries'
import {
  countActiveFilters,
  filtersFromParams,
  paramsFromFilters,
} from '@/lib/filterParams'
import { useDocumentTitle } from '@/lib/hooks'
import type { ListCategory } from '@/lib/tmdb'
import type { DiscoverFilters } from '@/types/tmdb'

const CURATED: Record<string, { category: ListCategory; title: string; blurb: string }> = {
  popular: { category: 'popular', title: 'Popular', blurb: 'What TMDB users are watching most.' },
  top_rated: {
    category: 'top_rated',
    title: 'Highest rated',
    blurb: "TMDB's best-reviewed films of all time.",
  },
  now_playing: {
    category: 'now_playing',
    title: 'In cinemas now',
    blurb: 'Currently on theatrical release.',
  },
  upcoming: { category: 'upcoming', title: 'Coming soon', blurb: 'Releasing in the weeks ahead.' },
}

export default function Browse() {
  const [params, setParams] = useSearchParams()
  const [panelOpen, setPanelOpen] = useState(false)
  const genres = useGenres()

  const listKey = params.get('list') ?? ''
  const curated = CURATED[listKey]
  const filters = useMemo(() => filtersFromParams(params), [params])
  const activeCount = countActiveFilters(filters)

  // A curated TMDB list and /discover are different endpoints; picking one
  // keeps the query key honest instead of pretending they are the same thing.
  const listQuery = useInfiniteList(curated?.category ?? 'popular')
  const discoverQuery = useDiscover(filters, !curated)
  const query = curated ? listQuery : discoverQuery

  const movies = flattenPages(query.data)
  const totalResults = query.data?.pages[0]?.total_results

  const heading = curated?.title ?? 'Browse every film'
  useDocumentTitle(`${heading} · CineSuggest`)

  const update = (next: Partial<DiscoverFilters>) => {
    const merged = { ...filters, ...next }
    // Changing a filter means you are no longer on a curated list.
    setParams(paramsFromFilters(merged), { replace: true })
  }

  const reset = () => setParams(new URLSearchParams(), { replace: true })

  const activeGenreNames = filters.genres
    .map((id) => genres.data?.find((g) => g.id === id)?.name)
    .filter(Boolean)

  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{heading}</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-300">
          {curated?.blurb ??
            'Filter TMDB by genre, release window, rating, runtime and language to narrow 900,000+ titles down to the one you want tonight.'}
        </p>
        {activeGenreNames.length ? (
          <p className="mt-3 text-sm text-ink-400">
            Filtering by <span className="text-amber-glow">{activeGenreNames.join(', ')}</span>
          </p>
        ) : null}
      </header>

      <div className="lg:grid lg:grid-cols-[18rem_1fr] lg:gap-10">
        {/* Mobile: a disclosure. Desktop: an always-visible sidebar. */}
        <div className="mb-6 lg:mb-0">
          <button
            type="button"
            onClick={() => setPanelOpen((open) => !open)}
            aria-expanded={panelOpen}
            aria-controls="filter-panel"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-ink-700 px-5 py-2.5 text-sm font-semibold text-ink-100 transition hover:border-amber-glow hover:text-amber-glow lg:hidden"
          >
            <FilterIcon className="h-4 w-4" />
            {panelOpen ? 'Hide filters' : 'Filters'}
            {activeCount ? (
              <span className="rounded-full bg-amber-glow px-1.5 text-[11px] font-bold text-ink-950">
                {activeCount}
              </span>
            ) : null}
          </button>

          <div
            id="filter-panel"
            className={`${panelOpen ? 'block' : 'hidden'} mt-5 lg:mt-0 lg:block`}
          >
            <div className="surface sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto rounded-2xl p-5">
              <h2 className="sr-only">Filters</h2>
              <FilterPanel
                filters={filters}
                onChange={update}
                onReset={reset}
                sortDisabled={Boolean(curated)}
              />
            </div>
          </div>
        </div>

        <div className="min-w-0">
          {query.isLoading ? (
            <GridSkeleton count={18} />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : movies.length === 0 ? (
            <EmptyState
              title="Nothing matches those filters"
              body="TMDB has no titles that satisfy every condition at once. Loosening the rating floor or widening the release window usually helps."
              action={
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-full bg-amber-glow px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-amber-deep"
                >
                  Reset filters
                </button>
              }
            />
          ) : (
            <>
              <div
                className={query.isFetching && !query.isFetchingNextPage ? 'opacity-60 transition-opacity' : ''}
              >
                <MovieGrid movies={movies} label={heading} />
              </div>
              <LoadMore
                hasNextPage={Boolean(query.hasNextPage)}
                isFetchingNextPage={query.isFetchingNextPage}
                fetchNextPage={() => void query.fetchNextPage()}
                loadedPages={query.data?.pages.length ?? 0}
                loadedCount={movies.length}
                totalResults={totalResults}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}


