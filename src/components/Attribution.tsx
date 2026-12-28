/**
 * TMDB requires attribution: their logo plus the exact notice below, and no
 * implication of endorsement. See https://www.themoviedb.org/about/logos-attribution
 */
export function TmdbLogo({ className = 'h-4 w-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 273.42 35.52"
      className={className}
      role="img"
      aria-label="The Movie Database"
    >
      <defs>
        <linearGradient id="tmdb-gradient" x1="0" y1="17.76" x2="273.42" y2="17.76" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#90cea1" />
          <stop offset="0.56" stopColor="#3cbec9" />
          <stop offset="1" stopColor="#00b3e5" />
        </linearGradient>
      </defs>
      <path
        fill="url(#tmdb-gradient)"
        d="M191.85,35.52H17.76A17.76,17.76,0,0,1,17.76,0H191.85a17.76,17.76,0,0,1,0,35.52ZM23.26,10.11H16.43V25.41h4.25V13.92h2.58Zm10.6,0H29.61V25.41h4.25V19.1h3.72v6.31h4.25V10.11H37.58v5.27H33.86Zm24.3,0H48.48V25.41h9.68V21.65H52.73V19.1h5.17V15.38H52.73V13.87h5.43Zm14.7,0H67.5l-2.26,7.7-2.26-7.7H57.62l5.15,15.3h4.94ZM78,10.11H73.74V25.41H78Zm11.37,0H84.08l-5.3,15.3h4.46l.87-2.75h5.17l.87,2.75h4.57Zm-2.65,5.22,1.48,4.74H85.21Z"
      />
      <path
        fill="currentColor"
        d="M107.4,25.41V10.11h5.94l3.09,9.45,3.09-9.45h5.94v15.3h-4.25V16.3l-3,9.11h-3.53l-3-9.11v9.11Zm30.07.35a8.11,8.11,0,1,1,8.3-8.11A8,8,0,0,1,137.47,25.76Zm0-3.94a4.17,4.17,0,1,0-3.92-4.17A3.9,3.9,0,0,0,137.47,21.82Zm22.33-11.71-5.15,15.3h-4.94l-5.15-15.3h4.65l2.26,7.7,2.26-7.7Zm5.58,0V25.41h-4.25V10.11Zm13.44,0v3.76h-5.43v1.51h5.17V19.1h-5.17v2.55h5.43v3.76h-9.68V10.11Z"
      />
    </svg>
  )
}

export function AttributionNotice({ className = '' }: { className?: string }) {
  return (
    <p className={`text-xs leading-relaxed text-ink-400 ${className}`}>
      This product uses the TMDB API but is not endorsed or certified by TMDB.
    </p>
  )
}
