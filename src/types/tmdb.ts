/** Shapes returned by the TMDB API. Only the fields this app consumes are modelled. */

export interface Genre {
  id: number
  name: string
}

/** A movie as it appears in list endpoints (popular, search, discover, ...). */
export interface MovieSummary {
  id: number
  title: string
  original_title?: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date: string | null
  vote_average: number
  vote_count: number
  genre_ids?: number[]
  original_language?: string
  popularity?: number
  adult?: boolean
}

export interface Paginated<T> {
  page: number
  results: T[]
  total_pages: number
  total_results: number
}

export interface CastMember {
  id: number
  name: string
  character: string
  profile_path: string | null
  order: number
  credit_id: string
}

export interface CrewMember {
  id: number
  name: string
  job: string
  department: string
  profile_path: string | null
  credit_id: string
}

export interface Credits {
  cast: CastMember[]
  crew: CrewMember[]
}

export interface Video {
  id: string
  key: string
  name: string
  site: string
  type: string
  official: boolean
  published_at?: string
}

export interface WatchProvider {
  provider_id: number
  provider_name: string
  logo_path: string | null
  display_priority?: number
}

export interface WatchProviderRegion {
  link?: string
  flatrate?: WatchProvider[]
  rent?: WatchProvider[]
  buy?: WatchProvider[]
  free?: WatchProvider[]
  ads?: WatchProvider[]
}

export interface ProductionCompany {
  id: number
  name: string
  logo_path: string | null
  origin_country: string
}

export interface MovieDetails extends MovieSummary {
  genres: Genre[]
  runtime: number | null
  status: string
  tagline: string | null
  budget: number
  revenue: number
  homepage: string | null
  imdb_id: string | null
  spoken_languages?: { iso_639_1: string; english_name: string }[]
  production_companies?: ProductionCompany[]
  belongs_to_collection?: { id: number; name: string; poster_path: string | null } | null
  credits?: Credits
  videos?: { results: Video[] }
  recommendations?: Paginated<MovieSummary>
  similar?: Paginated<MovieSummary>
  'watch/providers'?: { results: Record<string, WatchProviderRegion> }
  release_dates?: {
    results: {
      iso_3166_1: string
      release_dates: { certification: string; type: number }[]
    }[]
  }
}

export interface PersonSummary {
  id: number
  name: string
  profile_path: string | null
  known_for_department?: string
}

export interface PersonDetails extends PersonSummary {
  biography: string
  birthday: string | null
  deathday: string | null
  place_of_birth: string | null
  homepage: string | null
  movie_credits?: {
    cast: (MovieSummary & { character: string; credit_id: string })[]
    crew: (MovieSummary & { job: string; credit_id: string })[]
  }
}

export interface Language {
  iso_639_1: string
  english_name: string
  name: string
}

export interface ImageConfiguration {
  images: {
    secure_base_url: string
    poster_sizes: string[]
    backdrop_sizes: string[]
    profile_sizes: string[]
    logo_sizes: string[]
  }
}

/** Filters accepted by the Discover screen, mapped onto /discover/movie. */
export interface DiscoverFilters {
  genres: number[]
  yearFrom?: number
  yearTo?: number
  minRating?: number
  minVotes?: number
  language?: string
  runtimeMax?: number
  sortBy: string
}
