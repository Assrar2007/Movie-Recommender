import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SmartImage } from '@/components/SmartImage'
import { Rail } from '@/components/Rail'
import { CastRail } from '@/components/CastRail'
import { RatingControl } from '@/components/RatingControl'
import { WatchProviders } from '@/components/WatchProviders'
import { TrailerDialog } from '@/components/TrailerDialog'
import { pickTrailer } from '@/lib/video'
import { ErrorState } from '@/components/States'
import { BookmarkIcon, CheckIcon, ExternalIcon, PlayIcon, StarIcon } from '@/components/Icon'
import { useMovieDetails } from '@/lib/queries'
import { useLibrary } from '@/context/useLibrary'
import { useDocumentTitle } from '@/lib/hooks'
import {
  formatCompact,
  formatCurrency,
  formatDate,
  formatRating,
  formatRuntime,
  pickCertification,
  releaseYear,
} from '@/lib/format'

export default function MovieDetail() {
  const { id } = useParams<{ id: string }>()
  const movieId = Number(id)
  const { data: movie, isLoading, isError, error, refetch } = useMovieDetails(movieId)
  const library = useLibrary()
  const [trailerOpen, setTrailerOpen] = useState(false)

  const trailer = useMemo(() => pickTrailer(movie?.videos?.results), [movie])
  useDocumentTitle(movie ? `${movie.title} (${releaseYear(movie.release_date)}) · CineSuggest` : undefined)

  if (isLoading) return <DetailSkeleton />
  if (isError || !movie) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <ErrorState error={error} onRetry={() => void refetch()} />
      </div>
    )
  }

  const entry = library.get(movie.id)
  const genreIds = movie.genres.map((genre) => genre.id)
  const certification = pickCertification(movie.release_dates?.results)
  const director = movie.credits?.crew.filter((member) => member.job === 'Director') ?? []
  const writers =
    movie.credits?.crew.filter((member) =>
      ['Screenplay', 'Writer', 'Story'].includes(member.job),
    ) ?? []
  const rating = formatRating(movie.vote_average)
  const runtime = formatRuntime(movie.runtime)

  const facts: { label: string; value: string | null }[] = [
    { label: 'Status', value: movie.status || null },
    { label: 'Released', value: formatDate(movie.release_date) },
    { label: 'Runtime', value: runtime },
    { label: 'Original title', value: movie.original_title !== movie.title ? movie.original_title ?? null : null },
    {
      label: 'Language',
      value: movie.spoken_languages?.map((language) => language.english_name).join(', ') || null,
    },
    { label: 'Budget', value: formatCurrency(movie.budget) },
    { label: 'Revenue', value: formatCurrency(movie.revenue) },
    {
      label: 'Studios',
      value: movie.production_companies?.slice(0, 3).map((company) => company.name).join(', ') || null,
    },
  ].filter((fact) => fact.value)

  return (
    <article className="pb-6">
      {/* Backdrop banner */}
      <div className="relative">
        <div className="relative h-[42vh] min-h-[280px] w-full overflow-hidden sm:h-[52vh]">
          <SmartImage
            path={movie.backdrop_path}
            alt=""
            kind="backdrop"
            sizes="100vw"
            priority
            className="h-full w-full object-cover object-top"
          />
          {/* Enough scrim for legible text, not so much that a dark backdrop
              turns into a black rectangle. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/55 to-ink-950/5"
          />
        </div>

        <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8">
          <div className="-mt-28 flex flex-col gap-7 sm:-mt-36 sm:flex-row sm:gap-9">
            <div className="w-36 shrink-0 sm:w-56 lg:w-64">
              <SmartImage
                path={movie.poster_path}
                alt={`${movie.title} poster`}
                kind="poster"
                sizes="(min-width: 1024px) 256px, (min-width: 640px) 224px, 144px"
                priority
                fallbackLabel={movie.title}
                className="aspect-[2/3] w-full rounded-2xl object-cover shadow-[var(--shadow-lift)] ring-1 ring-ink-700"
              />
            </div>

            <div className="min-w-0 flex-1 sm:pt-28">
              <h1 className="font-display text-3xl font-semibold leading-tight sm:text-5xl">
                {movie.title}{' '}
                <span className="font-light text-ink-400">({releaseYear(movie.release_date)})</span>
              </h1>
              {movie.tagline ? (
                <p className="mt-2 text-base italic text-ink-300">{movie.tagline}</p>
              ) : null}

              <ul className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-300">
                {rating ? (
                  <li className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-1 font-semibold text-amber-glow">
                    <StarIcon className="h-4 w-4 fill-current" strokeWidth={0} />
                    {rating}
                    <span className="font-normal text-ink-400">
                      /10 · {formatCompact(movie.vote_count) ?? movie.vote_count} votes
                    </span>
                  </li>
                ) : null}
                {certification ? (
                  <li className="rounded border border-ink-600 px-1.5 py-0.5 text-xs font-semibold">
                    {certification}
                  </li>
                ) : null}
                {runtime ? <li>{runtime}</li> : null}
              </ul>

              {movie.genres.length ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {movie.genres.map((genre) => (
                    <li key={genre.id}>
                      <Link
                        to={`/browse?genres=${genre.id}`}
                        className="inline-block rounded-full border border-ink-700 px-3 py-1 text-sm text-ink-200 transition hover:border-amber-glow hover:text-amber-glow"
                      >
                        {genre.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-6 flex flex-wrap gap-3">
                {trailer ? (
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-amber-glow px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-amber-deep"
                  >
                    <PlayIcon className="h-4 w-4 fill-current" strokeWidth={0} />
                    Play trailer
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => library.toggleWatchlist(movie, genreIds)}
                  aria-pressed={entry?.inWatchlist ?? false}
                  className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                    entry?.inWatchlist
                      ? 'border-amber-glow bg-amber-glow/15 text-amber-glow'
                      : 'border-ink-600 text-ink-100 hover:border-amber-glow hover:text-amber-glow'
                  }`}
                >
                  <BookmarkIcon className={`h-4 w-4 ${entry?.inWatchlist ? 'fill-current' : ''}`} />
                  {entry?.inWatchlist ? 'On watchlist' : 'Add to watchlist'}
                </button>

                <button
                  type="button"
                  onClick={() => library.toggleWatched(movie, genreIds)}
                  aria-pressed={entry?.watched ?? false}
                  className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                    entry?.watched
                      ? 'border-amber-glow bg-amber-glow/15 text-amber-glow'
                      : 'border-ink-600 text-ink-100 hover:border-amber-glow hover:text-amber-glow'
                  }`}
                >
                  <CheckIcon className="h-4 w-4" />
                  {entry?.watched ? 'Watched' : 'Mark as watched'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-[88rem] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex min-w-0 flex-col gap-12">
            <section aria-labelledby="overview-heading">
              <h2 id="overview-heading" className="mb-3 text-xl font-semibold">
                Overview
              </h2>
              <p className="max-w-3xl text-[0.95rem] leading-relaxed text-ink-200">
                {movie.overview || 'TMDB has no synopsis for this title yet.'}
              </p>

              {director.length || writers.length ? (
                <dl className="mt-6 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                  {director.length ? (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                        {director.length > 1 ? 'Directors' : 'Director'}
                      </dt>
                      <dd className="mt-1 text-sm">
                        {director.map((person, index) => (
                          <span key={person.credit_id}>
                            {index > 0 ? ', ' : ''}
                            <Link to={`/person/${person.id}`} className="text-ink-100 hover:text-amber-glow">
                              {person.name}
                            </Link>
                          </span>
                        ))}
                      </dd>
                    </div>
                  ) : null}
                  {writers.length ? (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                        Writing
                      </dt>
                      <dd className="mt-1 text-sm">
                        {[...new Map(writers.map((w) => [w.id, w])).values()]
                          .slice(0, 4)
                          .map((person, index) => (
                            <span key={person.credit_id}>
                              {index > 0 ? ', ' : ''}
                              <Link to={`/person/${person.id}`} className="text-ink-100 hover:text-amber-glow">
                                {person.name}
                              </Link>
                            </span>
                          ))}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
            </section>

            <section aria-labelledby="cast-heading">
              <h2 id="cast-heading" className="mb-4 text-xl font-semibold">
                Top billed cast
              </h2>
              <CastRail cast={(movie.credits?.cast ?? []).slice(0, 18)} />
            </section>

            <section aria-labelledby="watch-heading">
              <h2 id="watch-heading" className="mb-4 text-xl font-semibold">
                Where to watch
              </h2>
              <WatchProviders
                results={movie['watch/providers']?.results}
                movieTitle={movie.title}
              />
            </section>

            {movie.recommendations?.results.length ? (
              <Rail
                title="If you liked this"
                subtitle="TMDB's recommendations, based on what other viewers watched next"
                movies={movie.recommendations.results.slice(0, 20)}
              />
            ) : null}

            {movie.similar?.results.length ? (
              <Rail
                title="Similar titles"
                subtitle="Matched by genre and keywords"
                movies={movie.similar.results.slice(0, 20)}
              />
            ) : null}
          </div>

          <aside className="flex flex-col gap-8">
            <section className="surface rounded-2xl p-5">
              <h2 className="mb-4 text-base font-semibold">Your rating</h2>
              <RatingControl
                label="Score out of 10"
                value={entry?.rating ?? null}
                onChange={(value) => library.setRating(movie, value, genreIds)}
              />
              <p className="mt-3 text-xs leading-relaxed text-ink-500">
                Ratings stay in this browser and shape the &ldquo;Picked for you&rdquo; shelves on
                the home page. Nothing is sent to TMDB or anywhere else.
              </p>
            </section>

            {facts.length ? (
              <section className="surface rounded-2xl p-5">
                <h2 className="mb-4 text-base font-semibold">Details</h2>
                <dl className="flex flex-col gap-3.5">
                  {facts.map((fact) => (
                    <div key={fact.label}>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                        {fact.label}
                      </dt>
                      <dd className="mt-0.5 text-sm text-ink-200">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            <section className="surface rounded-2xl p-5">
              <h2 className="mb-3 text-base font-semibold">Links</h2>
              <ul className="flex flex-col gap-2 text-sm">
                <li>
                  <a
                    href={`https://www.themoviedb.org/movie/${movie.id}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 text-ink-200 hover:text-amber-glow"
                  >
                    View on TMDB <ExternalIcon className="h-3.5 w-3.5" />
                  </a>
                </li>
                {movie.imdb_id ? (
                  <li>
                    <a
                      href={`https://www.imdb.com/title/${movie.imdb_id}/`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 text-ink-200 hover:text-amber-glow"
                    >
                      View on IMDb <ExternalIcon className="h-3.5 w-3.5" />
                    </a>
                  </li>
                ) : null}
                {movie.homepage ? (
                  <li>
                    <a
                      href={movie.homepage}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 text-ink-200 hover:text-amber-glow"
                    >
                      Official site <ExternalIcon className="h-3.5 w-3.5" />
                    </a>
                  </li>
                ) : null}
              </ul>
            </section>
          </aside>
        </div>
      </div>

      <TrailerDialog
        video={trailer}
        movieTitle={movie.title}
        open={trailerOpen}
        onClose={() => setTrailerOpen(false)}
      />
    </article>
  )
}

function DetailSkeleton() {
  return (
    <div>
      <div className="shimmer h-[42vh] min-h-[280px] w-full sm:h-[52vh]" />
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8">
        <div className="-mt-28 flex flex-col gap-7 sm:-mt-36 sm:flex-row sm:gap-9">
          <div className="shimmer aspect-[2/3] w-36 shrink-0 rounded-2xl sm:w-56 lg:w-64" />
          <div className="flex-1 sm:pt-28">
            <div className="shimmer h-10 w-3/4 rounded" />
            <div className="shimmer mt-4 h-4 w-1/3 rounded" />
            <div className="shimmer mt-6 h-10 w-64 rounded-full" />
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-3">
          <div className="shimmer h-4 w-full rounded" />
          <div className="shimmer h-4 w-11/12 rounded" />
          <div className="shimmer h-4 w-2/3 rounded" />
        </div>
      </div>
      <span className="sr-only" role="status">
        Loading movie details
      </span>
    </div>
  )
}
