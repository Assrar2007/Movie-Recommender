import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { SearchBox } from './SearchBox'
import { AttributionNotice, TmdbLogo } from './Attribution'
import { CompassIcon, FilmIcon, LibraryIcon, OfflineIcon } from './Icon'
import { useOnlineStatus } from '@/lib/hooks'
import { useLibrary } from '@/context/useLibrary'

const NAV = [
  { to: '/', label: 'Discover', Icon: CompassIcon, end: true },
  { to: '/browse', label: 'Browse', Icon: FilmIcon, end: false },
  { to: '/library', label: 'My library', Icon: LibraryIcon, end: false },
]

export function Layout() {
  const location = useLocation()
  const online = useOnlineStatus()
  const { watchlist } = useLibrary()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Route changes should land the user at the top, like a real page load.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname, location.search])

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link surface rounded-lg px-4 py-2 text-sm font-semibold">
        Skip to main content
      </a>

      {!online ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-ember/15 px-4 py-2 text-center text-sm text-ember"
        >
          <OfflineIcon className="h-4 w-4" />
          You&rsquo;re offline — showing whatever was already loaded.
        </div>
      ) : null}

      <header
        className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
          scrolled
            ? 'border-ink-800 bg-ink-950/90 backdrop-blur-xl'
            : 'border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-[88rem] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-glow to-ember text-ink-950">
              <FilmIcon className="h-5 w-5" strokeWidth={2} />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">
              Cine<span className="text-amber-glow">Suggest</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="order-3 w-full sm:order-none sm:w-auto">
            <ul className="flex items-center gap-1">
              {NAV.map(({ to, label, Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition ${
                        isActive
                          ? 'bg-ink-800 text-amber-glow'
                          : 'text-ink-300 hover:bg-ink-900 hover:text-ink-100'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                    {to === '/library' && watchlist.length ? (
                      <span className="rounded-full bg-amber-glow px-1.5 text-[10px] font-bold text-ink-950">
                        {watchlist.length}
                        <span className="sr-only"> saved titles</span>
                      </span>
                    ) : null}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto min-w-0 flex-1 sm:max-w-sm">
            <SearchBox />
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="mt-20 border-t border-ink-800 bg-ink-950/60">
        <div className="mx-auto flex max-w-[88rem] flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-xl">
            <div className="flex items-center gap-3 text-ink-100">
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center"
              >
                <TmdbLogo className="h-5 w-auto" />
                <span className="sr-only">The Movie Database</span>
              </a>
            </div>
            <AttributionNotice className="mt-3" />
            <p className="mt-2 text-xs text-ink-500">
              All movie data, posters and artwork are supplied by TMDB. CineSuggest is an
              independent, non-commercial project.
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link to="/settings" className="text-ink-300 transition hover:text-amber-glow">
              Settings
            </Link>
            <Link to="/about" className="text-ink-300 transition hover:text-amber-glow">
              About &amp; credits
            </Link>
            <a
              href="https://github.com/Assrar2007/Movie-Recommender"
              target="_blank"
              rel="noreferrer noopener"
              className="text-ink-300 transition hover:text-amber-glow"
            >
              Source code
            </a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
