import { Dialog } from './Dialog'
import type { Video } from '@/types/tmdb'

export function TrailerDialog({
  video,
  movieTitle,
  open,
  onClose,
}: {
  video: Video | null
  movieTitle: string
  open: boolean
  onClose: () => void
}) {
  if (!video) return null
  return (
    <Dialog open={open} onClose={onClose} title={`${movieTitle} — ${video.name}`} widthClass="max-w-4xl">
      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
        {/* Only mounted while open, so the embed never loads or plays in the background. */}
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.key}?autoplay=1&rel=0`}
          title={`${movieTitle} — ${video.name}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-full w-full border-0"
        />
      </div>
      <p className="mt-3 text-xs text-ink-500">
        Hosted on YouTube. Playback is subject to YouTube&rsquo;s own terms and privacy policy.
      </p>
    </Dialog>
  )
}
