import type { Video } from '@/types/tmdb'

/**
 * Picks the most representative YouTube clip: an official trailer if there is
 * one, then any trailer, then a teaser or clip.
 */
export function pickTrailer(videos: Video[] | undefined): Video | null {
  if (!videos?.length) return null
  const youtube = videos.filter((video) => video.site === 'YouTube' && video.key)
  const rank = (video: Video) => {
    if (video.type === 'Trailer') return video.official ? 0 : 1
    if (video.type === 'Teaser') return video.official ? 2 : 3
    if (video.type === 'Clip') return 4
    return 5
  }
  return [...youtube].sort((a, b) => rank(a) - rank(b))[0] ?? null
}
