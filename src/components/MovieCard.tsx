import { memo } from 'react'
import { Link } from 'react-router-dom'
import { SmartImage } from './SmartImage'
import { BookmarkIcon, CheckIcon, StarIcon } from './Icon'
import { formatRating, releaseYear } from '@/lib/format'
import { useLibrary } from '@/context/useLibrary'
import type { MovieSummary } from '@/types/tmdb'

const CARD_SIZES =
  '(min-width: 1280px) 180px, (min-width: 1024px) 200px, (min-width: 768px) 22vw, (min-width: 640px) 30vw, 44vw'

interface MovieCardProps {
  movie: MovieSummary
  priority?: boolean
}

/**
 * One poster tile. The whole tile is a link (via a stretched overlay) so the
 * hit area is large, while the save button stays a real sibling button rather
 * than an interactive element nested inside an anchor.
 */
function MovieCardImpl({ movie, priority = false }: MovieCardProps) {
  const library = useLibrary()
  const entry = library.get(movie.id)
  const saved = entry?.inWatchlist ?? false
  const watched = entry?.watched ?? false
  const rating = formatRating(movie.vote_average)
  const year = releaseYear(movie.release_date)

  return (
    <article className="group relative">
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-ink-850 shadow-[var(--shadow-lift)] ring-1 ring-ink-800 transition duration-300 group-hover:ring-amber-glow/40 group-focus-within:ring-amber-glow/60">
        <SmartImage
          path={movie.poster_path}
          alt={`${movie.title} poster`}
          kind="poster"
          sizes={CARD_SIZES}
          priority={priority}
          fallbackLabel={movie.title}
          className="aspect-[2/3] w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink-950/90 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100"
          aria-hidden="true"
        />

        {rating ? (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink-950/80 px-2 py-0.5 text-[11px] font-semibold text-amber-glow backdrop-blur-sm">
            <StarIcon className="h-3 w-3 fill-current" strokeWidth={0} />
            {rating}
            <span className="sr-only">out of 10 on TMDB</span>
          </span>
        ) : null}

        {watched ? (
          <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-amber-glow text-ink-950">
            <CheckIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
            <span className="sr-only">Watched</span>
          </span>
        ) : null}

        <Link
          to={`/movie/${movie.id}`}
          className="absolute inset-0 rounded-[var(--radius-card)]"
          aria-label={`${movie.title}${year !== '—' ? `, ${year}` : ''} — view details`}
        >
          <span className="sr-only">View details</span>
        </Link>

        <button
          type="button"
          onClick={() => library.toggleWatchlist(movie)}
          aria-pressed={saved}
          className={`absolute bottom-2 right-2 z-10 grid h-9 w-9 place-items-center rounded-full border backdrop-blur-sm transition ${
            saved
              ? 'border-amber-glow bg-amber-glow text-ink-950'
              : 'border-ink-600/70 bg-ink-950/70 text-ink-200 opacity-0 hover:border-amber-glow hover:text-amber-glow group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100'
          }`}
        >
          <BookmarkIcon className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
          <span className="sr-only">
            {saved ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
          </span>
        </button>
      </div>

      <h3 className="mt-2.5 line-clamp-2 text-sm font-medium leading-snug text-ink-100">
        {movie.title}
      </h3>
      <p className="mt-0.5 text-xs text-ink-400">{year}</p>
    </article>
  )
}

export const MovieCard = memo(MovieCardImpl)
