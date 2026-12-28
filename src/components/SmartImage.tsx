import { useState } from 'react'
import { defaultSrc, imageSrcSet } from '@/lib/images'
import { FilmIcon } from './Icon'

interface SmartImageProps {
  path: string | null | undefined
  alt: string
  kind: 'poster' | 'backdrop' | 'profile'
  /** `sizes` hint so the browser picks the right width from the srcset. */
  sizes: string
  className?: string
  /** The first screenful should not be lazy — it is the LCP candidate. */
  priority?: boolean
  fallbackLabel?: string
}

/**
 * A TMDB image with a responsive srcset, a reserved aspect box (so nothing
 * reflows while artwork loads) and a graphic fallback when TMDB has no file.
 */
export function SmartImage({
  path,
  alt,
  kind,
  sizes,
  className = '',
  priority = false,
  fallbackLabel,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false)
  const src = defaultSrc(path, kind)
  const showFallback = !src || failed

  if (showFallback) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-ink-850 text-ink-500 ${className}`}
        role="img"
        aria-label={`${alt} — artwork unavailable`}
      >
        <FilmIcon className="h-7 w-7 opacity-60" />
        {fallbackLabel ? (
          <span className="px-3 text-center text-[11px] leading-tight text-ink-400">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    )
  }

  return (
    <img
      src={src}
      srcSet={imageSrcSet(path, kind)}
      sizes={sizes}
      alt={alt}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  )
}
