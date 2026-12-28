/**
 * Optional TMDB proxy for CineSuggest (Cloudflare Workers).
 *
 * GitHub Pages serves static files only, so a credential shipped to the browser
 * is readable by anyone. This Worker keeps the token server-side: the browser
 * calls the Worker, the Worker calls TMDB.
 *
 * Deploy:
 *   npx wrangler deploy worker/index.js --name cinesuggest-tmdb
 *   npx wrangler secret put TMDB_TOKEN        # v4 read access token
 *   npx wrangler secret put ALLOWED_ORIGIN    # e.g. https://assrar2007.github.io
 *
 * Then build the site with VITE_TMDB_PROXY_URL=https://<worker>.workers.dev
 */

const TMDB_ROOT = 'https://api.themoviedb.org/3'

/** Only the endpoints the app actually uses; everything else is refused. */
const ALLOWED_PATHS = [
  /^\/movie\/(popular|top_rated|now_playing|upcoming)$/,
  /^\/movie\/\d+$/,
  /^\/movie\/\d+\/(credits|recommendations|similar|videos|watch\/providers)$/,
  /^\/trending\/movie\/(day|week)$/,
  /^\/search\/movie$/,
  /^\/discover\/movie$/,
  /^\/genre\/movie\/list$/,
  /^\/person\/\d+$/,
  /^\/configuration$/,
  /^\/configuration\/languages$/,
]

function corsHeaders(origin, allowed) {
  // When ALLOWED_ORIGIN is unset the Worker is open; set it in production.
  const value = !allowed || allowed === '*' ? '*' : allowed === origin ? origin : null
  if (!value) return null
  return {
    'access-control-allow-origin': value,
    'access-control-allow-methods': 'GET,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  }
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('origin') ?? ''
    const cors = corsHeaders(origin, env.ALLOWED_ORIGIN)

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: cors ? 204 : 403, headers: cors ?? {} })
    }
    if (!cors) return new Response('Origin not allowed', { status: 403 })
    if (request.method !== 'GET') {
      return new Response('Method not allowed', { status: 405, headers: cors })
    }
    if (!env.TMDB_TOKEN) {
      return new Response('TMDB_TOKEN secret is not configured', { status: 500, headers: cors })
    }

    const incoming = new URL(request.url)
    if (!ALLOWED_PATHS.some((pattern) => pattern.test(incoming.pathname))) {
      return new Response('Endpoint not allowed', { status: 404, headers: cors })
    }

    const target = new URL(TMDB_ROOT + incoming.pathname)
    for (const [key, value] of incoming.searchParams) {
      // Never let a caller smuggle in its own credential.
      if (key === 'api_key' || key === 'session_id') continue
      target.searchParams.set(key, value)
    }

    // Cache at the edge: identical requests cost TMDB nothing and return fast.
    const cacheKey = new Request(target.toString(), { method: 'GET' })
    const cache = caches.default
    const cached = await cache.match(cacheKey)
    if (cached) {
      const hit = new Response(cached.body, cached)
      for (const [key, value] of Object.entries(cors)) hit.headers.set(key, value)
      hit.headers.set('x-proxy-cache', 'HIT')
      return hit
    }

    const upstream = await fetch(target.toString(), {
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${env.TMDB_TOKEN}`,
      },
    })

    const response = new Response(upstream.body, {
      status: upstream.status,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
    if (upstream.ok) {
      response.headers.set('cache-control', 'public, max-age=300, s-maxage=3600')
      ctx.waitUntil(cache.put(cacheKey, response.clone()))
    } else {
      response.headers.set('cache-control', 'no-store')
      if (upstream.status === 429) {
        const retryAfter = upstream.headers.get('retry-after')
        if (retryAfter) response.headers.set('retry-after', retryAfter)
      }
    }
    for (const [key, value] of Object.entries(cors)) response.headers.set(key, value)
    response.headers.set('x-proxy-cache', 'MISS')
    return response
  },
}
