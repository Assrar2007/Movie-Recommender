import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SmartImage } from './SmartImage'
import { BookmarkIcon, PlayIcon, StarIcon } from './Icon'
import { formatRating, releaseYear } from '@/lib/format'
import { useLibrary } from '@/context/useLibrary'
import type { MovieSummary } from '@/types/tmdb'

/**
 * The front-page feature. It rotates through a handful of trending titles, but
 * stops the moment the user interacts or if they prefer reduced motion — an
 * auto-advancing carousel that fights the reader is worse than a static image.
 */
export function Hero({ movies, isLoading }: { movies: MovieSummary[]; isLoading: boolean }) {
  const slides = movies.filter((m) => m.backdrop_path).slice(0, 5)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const library = useLibrary()

  useEffect(() => {
    if (paused || slides.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 8000)
    return () => clearInterval(timer)
  }, [paused, slides.length])

  if (isLoading) {
    return <div className="shimmer h-[58vh] min-h-[420px] w-full sm:rounded-3xl" />
  }
  if (!slides.length) return null

  const movie = slides[Math.min(index, slides.length - 1)]
  const saved = library.get(movie.id)?.inWatchlist ?? false
  const rating = formatRating(movie.vote_average)

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured trending movies"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      className="relative overflow-hidden sm:rounded-3xl"
    >
      <div
        aria-live="polite"
        aria-atomic="true"
        className="relative h-[58vh] min-h-[420px] w-full"
      >
        <SmartImage
          key={movie.id}
          path={movie.backdrop_path}
          alt=""
          kind="backdrop"
          sizes="100vw"
          priority
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/10"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-ink-950/90 via-ink-950/30 to-transparent"
        />

        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-14">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-glow/30 bg-amber-glow/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-glow">
            Trending now
          </p>
          <h1 className="max-w-3xl font-display text-3xl font-semibold leading-tight text-ink-100 sm:text-5xl lg:text-6xl">
            {movie.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-300">
            <span>{releaseYear(movie.release_date)}</span>
            {rating ? (
              <span className="inline-flex items-center gap-1.5 text-amber-glow">
                <StarIcon className="h-4 w-4 fill-current" strokeWidth={0} />
                {rating}
                <span className="sr-only">out of 10 on TMDB</span>
              </span>
            ) : null}
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-200 line-clamp-3-safe sm:text-base">
            {movie.overview}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/movie/${movie.id}`}
              className="inline-flex items-center gap-2 rounded-full bg-amber-glow px-6 py-3 text-sm font-semibold text-ink-950 transition hover:bg-amber-deep"
            >
              <PlayIcon className="h-4 w-4 fill-current" strokeWidth={0} />
              View details
              <span className="sr-only"> for {movie.title}</span>
            </Link>
            <button
              type="button"
              onClick={() => library.toggleWatchlist(movie)}
              aria-pressed={saved}
              className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition ${
                saved
                  ? 'border-amber-glow bg-amber-glow/15 text-amber-glow'
                  : 'border-ink-600 bg-ink-950/50 text-ink-100 hover:border-amber-glow hover:text-amber-glow'
              }`}
            >
              <BookmarkIcon className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
              {saved ? 'On your watchlist' : 'Add to watchlist'}
            </button>
          </div>
        </div>
      </div>

      {slides.length > 1 ? (
        <div className="absolute right-6 top-6 flex gap-2 sm:right-10">
          {slides.map((slide, slideIndex) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => {
                setIndex(slideIndex)
                setPaused(true)
              }}
              aria-current={slideIndex === index}
              className={`h-1.5 rounded-full transition-all ${
                slideIndex === index ? 'w-7 bg-amber-glow' : 'w-3 bg-ink-100/35 hover:bg-ink-100/60'
              }`}
            >
              <span className="sr-only">Show {slide.title}</span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  )
}
