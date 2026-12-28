import { useQueries } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Hero } from '@/components/Hero'
import { Rail } from '@/components/Rail'
import { ErrorState } from '@/components/States'
import { useGenres, useTrending, queryKeys } from '@/lib/queries'
import { tmdb } from '@/lib/tmdb'
import { useLibrary } from '@/context/useLibrary'
import { useDocumentTitle } from '@/lib/hooks'
import type { MovieSummary } from '@/types/tmdb'

/** Genre shelves shown to everyone, chosen for breadth rather than popularity. */
const SHOWCASE_GENRES = [
  { id: 878, name: 'Science fiction' },
  { id: 27, name: 'Horror' },
  { id: 35, name: 'Comedy' },
  { id: 16, name: 'Animation' },
]

export default function Home() {
  useDocumentTitle('CineSuggest — find your next film')
  const library = useLibrary()
  const genresQuery = useGenres()
  const trending = useTrending('week')

  const lists = useQueries({
    queries: (['popular', 'now_playing', 'upcoming', 'top_rated'] as const).map((category) => ({
      queryKey: queryKeys.list(category, 1),
      queryFn: ({ signal }: { signal: AbortSignal }) => tmdb.list(category, 1, signal),
    })),
  })
  const [popular, nowPlaying, upcoming, topRated] = lists

  // Personalised shelves: one per top genre the user actually rates well.
  // The query is a plain TMDB discover call — no model, nothing hidden.
  const topAffinities = library.affinity.filter((a) => a.score > 0 && a.count >= 2).slice(0, 2)
  const personal = useQueries({
    queries: topAffinities.map((affinity) => ({
      queryKey: ['personal', affinity.genreId],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        tmdb.discover(
          {
            genres: [affinity.genreId],
            sortBy: 'vote_average.desc',
            minVotes: 500,
            minRating: 6.5,
          },
          1,
          signal,
        ),
      enabled: library.personalisable,
      staleTime: 30 * 60 * 1000,
    })),
  })

  const genreShelves = useQueries({
    queries: SHOWCASE_GENRES.map((genre) => ({
      queryKey: ['genre-shelf', genre.id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        tmdb.discover({ genres: [genre.id], sortBy: 'popularity.desc', minVotes: 200 }, 1, signal),
      staleTime: 30 * 60 * 1000,
    })),
  })

  const seen = new Set(library.entries.filter((e) => e.watched).map((e) => e.id))
  const unseen = (movies: MovieSummary[] | undefined) =>
    (movies ?? []).filter((movie) => !seen.has(movie.id))

  const genreName = (id: number) => genresQuery.data?.find((g) => g.id === id)?.name ?? 'your taste'

  // Only a total failure of the front page is worth replacing the page with an error.
  if (trending.isError && popular.isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <ErrorState error={trending.error} onRetry={() => void trending.refetch()} />
      </div>
    )
  }

  return (
    <div className="pb-10">
      <div className="sm:mx-auto sm:max-w-[88rem] sm:px-6 sm:pt-4 lg:px-8">
        <Hero movies={trending.data?.results ?? []} isLoading={trending.isLoading} />
      </div>

      <div className="mx-auto mt-12 flex max-w-[88rem] flex-col gap-14 px-4 sm:px-6 lg:px-8">
        <Rail
          title="Trending this week"
          subtitle="What the rest of TMDB is watching right now"
          movies={trending.data?.results.slice(5) ?? []}
          isLoading={trending.isLoading}
          viewAllHref="/browse?sort=popularity.desc"
          priority
        />

        {library.personalisable && topAffinities.length ? (
          <section className="rounded-3xl border border-amber-glow/20 bg-amber-glow/[0.04] p-5 sm:p-8">
            <div className="mb-6">
              <h2 className="font-display text-xl font-semibold sm:text-2xl">Picked for you</h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-300">
                Highly rated titles in the genres you rate most generously. This is a simple
                genre match against your own ratings — not a learned model — and it only ever
                reads data stored in this browser.
              </p>
            </div>
            <div className="flex flex-col gap-10">
              {topAffinities.map((affinity, index) => (
                <Rail
                  key={affinity.genreId}
                  title={`More ${genreName(affinity.genreId).toLowerCase()}`}
                  subtitle={`Because you rated ${affinity.count} ${genreName(affinity.genreId).toLowerCase()} ${affinity.count === 1 ? 'title' : 'titles'} well`}
                  movies={unseen(personal[index]?.data?.results)}
                  isLoading={personal[index]?.isLoading ?? false}
                  viewAllHref={`/browse?genres=${affinity.genreId}&sort=vote_average.desc`}
                />
              ))}
            </div>
          </section>
        ) : null}

        <Rail
          title="In cinemas now"
          subtitle="Currently on release"
          movies={nowPlaying.data?.results ?? []}
          isLoading={nowPlaying.isLoading}
          viewAllHref="/browse?list=now_playing"
        />

        <Rail
          title="Popular"
          movies={popular.data?.results ?? []}
          isLoading={popular.isLoading}
          viewAllHref="/browse?list=popular"
        />

        {library.watchlist.length ? (
          <section>
            <div className="mb-4 flex items-end justify-between">
              <h2 className="text-xl font-semibold sm:text-2xl">Still on your watchlist</h2>
              <Link to="/library" className="text-sm text-ink-300 hover:text-amber-glow">
                Manage
              </Link>
            </div>
            <Rail
              title="Watchlist"
              movies={library.watchlist.slice(0, 12).map((entry) => ({
                id: entry.id,
                title: entry.title,
                overview: '',
                poster_path: entry.posterPath,
                backdrop_path: null,
                release_date: entry.releaseDate,
                vote_average: entry.voteAverage,
                vote_count: 0,
                genre_ids: entry.genreIds,
              }))}
            />
          </section>
        ) : null}

        <Rail
          title="Coming soon"
          subtitle="Upcoming releases"
          movies={upcoming.data?.results ?? []}
          isLoading={upcoming.isLoading}
          viewAllHref="/browse?list=upcoming"
        />

        {SHOWCASE_GENRES.map((genre, index) => (
          <Rail
            key={genre.id}
            title={genre.name}
            movies={genreShelves[index]?.data?.results ?? []}
            isLoading={genreShelves[index]?.isLoading ?? false}
            viewAllHref={`/browse?genres=${genre.id}`}
          />
        ))}

        <Rail
          title="Highest rated of all time"
          subtitle="TMDB's best-reviewed films"
          movies={topRated.data?.results ?? []}
          isLoading={topRated.isLoading}
          viewAllHref="/browse?list=top_rated"
        />
      </div>
    </div>
  )
}
