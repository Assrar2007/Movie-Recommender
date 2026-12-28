# CineSuggest TMDB proxy

Optional. The app works without it — see the credential options in the root
`README.md`. Use this when you want a public deployment where the TMDB token is
**not** readable in the browser bundle.

## What it does

- Accepts `GET` requests on the same paths the app calls (`/movie/popular`,
  `/discover/movie`, …) and nothing else.
- Adds the TMDB bearer token server-side and forwards to `api.themoviedb.org/3`.
- Strips any `api_key` the caller tries to pass through.
- Restricts CORS to a single origin you configure.
- Caches successful responses at Cloudflare's edge for an hour, which keeps the
  whole site comfortably inside TMDB's rate limits however many visitors it has.

## Deploy

```bash
npx wrangler deploy worker/index.js --name cinesuggest-tmdb
npx wrangler secret put TMDB_TOKEN       # your v4 API Read Access Token
npx wrangler secret put ALLOWED_ORIGIN   # https://<user>.github.io
```

Then rebuild the site with the Worker's URL:

```bash
VITE_TMDB_PROXY_URL=https://cinesuggest-tmdb.<subdomain>.workers.dev npm run build
```

With `VITE_TMDB_PROXY_URL` set, `VITE_TMDB_TOKEN` is ignored and no credential
is compiled into the bundle at all.

## Limits

The Workers free plan allows 100,000 requests/day. Because responses are cached
at the edge, a typical visitor costs a handful of uncached requests.
