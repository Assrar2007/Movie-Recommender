import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Layout } from '@/components/Layout'
import { SetupGate } from '@/components/SetupGate'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { GridSkeleton } from '@/components/States'
import { LibraryProvider } from '@/context/LibraryProvider'
import { queryClient } from '@/lib/queryClient'
import Home from '@/routes/Home'

// Everything but the landing page is split out, so the first paint ships only
// what the home screen needs.
const Browse = lazy(() => import('@/routes/Browse'))
const Search = lazy(() => import('@/routes/Search'))
const MovieDetail = lazy(() => import('@/routes/MovieDetail'))
const Person = lazy(() => import('@/routes/Person'))
const Library = lazy(() => import('@/routes/Library'))
const Settings = lazy(() => import('@/routes/Settings'))
const About = lazy(() => import('@/routes/About'))
const NotFound = lazy(() => import('@/routes/NotFound'))

function RouteFallback() {
  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 lg:px-8">
      <span className="sr-only" role="status">
        Loading page
      </span>
      <GridSkeleton count={12} />
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <LibraryProvider>
          <SetupGate>
            {/*
              HashRouter rather than BrowserRouter: GitHub Pages serves static
              files only, so a refresh on /movie/123 would 404. Hash routes keep
              deep links and the back button working with no server rewrite.
            */}
            <HashRouter>
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route
                    path="browse"
                    element={
                      <Suspense fallback={<RouteFallback />}>
                        <Browse />
                      </Suspense>
                    }
                  />
                  <Route
                    path="search"
                    element={
                      <Suspense fallback={<RouteFallback />}>
                        <Search />
                      </Suspense>
                    }
                  />
                  <Route
                    path="movie/:id"
                    element={
                      <Suspense fallback={<RouteFallback />}>
                        <MovieDetail />
                      </Suspense>
                    }
                  />
                  <Route
                    path="person/:id"
                    element={
                      <Suspense fallback={<RouteFallback />}>
                        <Person />
                      </Suspense>
                    }
                  />
                  <Route
                    path="library"
                    element={
                      <Suspense fallback={<RouteFallback />}>
                        <Library />
                      </Suspense>
                    }
                  />
                  <Route
                    path="settings"
                    element={
                      <Suspense fallback={<RouteFallback />}>
                        <Settings />
                      </Suspense>
                    }
                  />
                  <Route
                    path="about"
                    element={
                      <Suspense fallback={<RouteFallback />}>
                        <About />
                      </Suspense>
                    }
                  />
                  <Route
                    path="*"
                    element={
                      <Suspense fallback={<RouteFallback />}>
                        <NotFound />
                      </Suspense>
                    }
                  />
                </Route>
              </Routes>
            </HashRouter>
          </SetupGate>
        </LibraryProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
