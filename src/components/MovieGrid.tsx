import { MovieCard } from './MovieCard'
import type { MovieSummary } from '@/types/tmdb'

/** The shared poster grid. `label` names the list for assistive technology. */
export function MovieGrid({ movies, label }: { movies: MovieSummary[]; label: string }) {
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
    >
      {movies.map((movie, index) => (
        <li key={movie.id}>
          <MovieCard movie={movie} priority={index < 6} />
        </li>
      ))}
    </ul>
  )
}
