/** Small presentation helpers, kept pure so they are trivially testable. */

export function releaseYear(date: string | null | undefined): string {
  if (!date) return '—'
  const year = date.slice(0, 4)
  return /^\d{4}$/.test(year) ? year : '—'
}

export function formatRuntime(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) return null
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!hours) return `${rest}m`
  return rest ? `${hours}h ${rest}m` : `${hours}h`
}

export function formatRating(vote: number | null | undefined): string | null {
  if (typeof vote !== 'number' || vote <= 0) return null
  return vote.toFixed(1)
}

export function formatDate(date: string | null | undefined): string | null {
  if (!date) return null
  const parsed = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export function formatCurrency(amount: number | null | undefined): string | null {
  if (!amount || amount <= 0) return null
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    notation: amount >= 1_000_000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(amount)
}

export function formatCompact(value: number | null | undefined): string | null {
  if (!value || value <= 0) return null
  return new Intl.NumberFormat(undefined, { notation: 'compact' }).format(value)
}

/** "Taken from the first country with a certification" — good enough for a badge. */
export function pickCertification(
  results: { iso_3166_1: string; release_dates: { certification: string }[] }[] | undefined,
  preferred = 'US',
): string | null {
  if (!results?.length) return null
  const ordered = [...results].sort((a, b) =>
    a.iso_3166_1 === preferred ? -1 : b.iso_3166_1 === preferred ? 1 : 0,
  )
  for (const entry of ordered) {
    const found = entry.release_dates.find((r) => r.certification?.trim())
    if (found) return found.certification.trim()
  }
  return null
}
