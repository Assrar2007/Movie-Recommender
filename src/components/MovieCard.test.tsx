import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MovieCard } from './MovieCard'
import { renderWithProviders, makeMovie } from '@/test/helpers'
import { LIBRARY_STORAGE_KEY, loadLibrary } from '@/lib/library'

describe('MovieCard', () => {
  it('labels the whole tile for screen readers with title and year', () => {
    renderWithProviders(<MovieCard movie={makeMovie()} />)
    expect(screen.getByRole('link', { name: /The Matrix, 1999 — view details/i })).toHaveAttribute(
      'href',
      '/movie/603',
    )
  })

  it('serves a responsive srcset rather than one fixed poster width', () => {
    renderWithProviders(<MovieCard movie={makeMovie()} />)
    const poster = screen.getByAltText('The Matrix poster')
    expect(poster).toHaveAttribute('srcset', expect.stringContaining('154w'))
    expect(poster).toHaveAttribute('sizes')
  })

  it('lazy-loads posters below the fold but not the priority ones', () => {
    const { rerender } = renderWithProviders(<MovieCard movie={makeMovie()} />)
    expect(screen.getByAltText('The Matrix poster')).toHaveAttribute('loading', 'lazy')
    rerender(<MovieCard movie={makeMovie()} priority />)
    expect(screen.getByAltText('The Matrix poster')).toHaveAttribute('loading', 'eager')
  })

  it('falls back to a labelled graphic when TMDB has no poster', () => {
    renderWithProviders(<MovieCard movie={makeMovie({ poster_path: null })} />)
    expect(screen.queryByRole('img', { name: /artwork unavailable/i })).toBeInTheDocument()
  })

  it('toggles the watchlist and persists it', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MovieCard movie={makeMovie()} />)

    const save = screen.getByRole('button', { name: /Add The Matrix to watchlist/i })
    expect(save).toHaveAttribute('aria-pressed', 'false')

    await user.click(save)

    const remove = screen.getByRole('button', { name: /Remove The Matrix from watchlist/i })
    expect(remove).toHaveAttribute('aria-pressed', 'true')
    expect(loadLibrary().entries['603'].inWatchlist).toBe(true)

    await user.click(remove)
    expect(localStorage.getItem(LIBRARY_STORAGE_KEY)).not.toContain('"inWatchlist": true')
  })

  it('shows the TMDB score, and omits it for unrated titles', () => {
    const { rerender } = renderWithProviders(<MovieCard movie={makeMovie()} />)
    expect(screen.getByText('8.2')).toBeInTheDocument()
    rerender(<MovieCard movie={makeMovie({ vote_average: 0 })} />)
    expect(screen.queryByText('0.0')).not.toBeInTheDocument()
  })
})
