# CineSuggest

A movie discovery app built on [The Movie Database](https://www.themoviedb.org/)
API. Browse what's trending, filter 900,000+ titles down to the one you want
tonight, read cast and crew, watch trailers, see where a film is streaming, and
keep a watchlist that never leaves your browser.

**Live:** https://assrar2007.github.io/Movie-Recommender/

> This product uses the TMDB API but is not endorsed or certified by TMDB.

---

## Features

**Discovery**
- Home page with a rotating trending feature, plus shelves for trending, in
  cinemas, popular, coming soon, highest rated and four genre showcases.
- `/discover`-backed browsing with filters for genre (multi-select), release
  window, minimum rating, maximum runtime, original language and sort order.
  Every filter lives in the URL, so a filtered view can be bookmarked and shared.
- TMDB's curated lists (popular, top rated, now playing, upcoming) as their own
  browsable views.
- Infinite scroll that auto-loads four pages and then hands control back to an
  explicit **Load more** button, so the footer stays reachable.

**Search**
- Debounced type-ahead in the header, implemented as a WAI-ARIA combobox:
  arrow keys move through suggestions, Enter opens one, Escape closes the list.
  <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>K</kbd> focuses it from anywhere.
- A full results page with client-side refinement by genre and order. The UI
  states plainly that refinement applies to the results already loaded, because
  TMDB's search endpoint returns one fixed relevance order.

**Movie pages**
- Backdrop, poster, tagline, synopsis, genres, runtime, certification, budget,
  revenue, studios and spoken languages.
- Top-billed cast and directing/writing credits, each linking to a person page
  with a deduplicated filmography.
- Trailer playback in an accessible modal, using `youtube-nocookie.com` and only
  mounting the embed once it is opened.
- Where-to-watch by region (JustWatch data via TMDB), with the region guessed
  from your locale and remembered.
- TMDB recommendations and similar titles as browsable rails.

**Your library**
- Watchlist, watched history and 1–10 ratings, persisted in `localStorage`.
- Export and import as JSON, and a confirmed destructive "clear everything".
- "Picked for you" shelves on the home page, driven by a deliberately simple and
  fully explained signal: the genres of titles you rated or watched, weighted by
  the score you gave, fed back into a TMDB discover query. It appears only after
  three ratings or five watched titles, and the About page spells out that it is
  genre matching, not a learned recommender.

**Everywhere**
- Responsive from 375px up; dark-only by design.
- Keyboard reachable throughout: skip link, visible focus rings, focus-trapped
  dialogs, `aria-pressed` toggles, labelled lists and live regions.
- Distinct empty, no-result, offline, rate-limited, unauthorized and not-found
  states rather than one generic error.
- `prefers-reduced-motion` is honoured, and the hero carousel stops on hover or
  focus.

## Tech stack

| Concern | Choice | Why |
| --- | --- | --- |
| Build | Vite 8 (Rolldown) | Fast dev server, small output, native TS |
| UI | React 19 + TypeScript 6 | Strict typing over the TMDB payloads |
| Routing | React Router 7 (`HashRouter`) | Deep links survive a refresh on GitHub Pages, which cannot rewrite URLs |
| Data | TanStack Query 5 | Caching, deduplication, infinite queries, request cancellation |
| Styling | Tailwind CSS 4 | CSS-first tokens in `src/styles/index.css`, no config file |
| Tests | Vitest + Testing Library | Same transform pipeline as the app |

TypeScript is pinned to 6.x rather than 7.x: `typescript-eslint` 8 does not yet
support TypeScript 7, and a linted codebase is worth more here than the newer
compiler.

### Project layout

```
src/
  components/   Presentational and interactive pieces (cards, rails, dialogs…)
  routes/       One file per screen; all but Home are lazy-loaded
  lib/          TMDB client, query hooks, images, formatting, persistence
  context/      Library provider (watchlist / watched / ratings)
  types/        TMDB response types
worker/         Optional Cloudflare Worker that proxies TMDB (see below)
```

## Getting started

Requires Node 20.19+ or 22.12+.

```bash
npm install
cp .env.example .env.local   # optional — see below
npm run dev
```

The dev server runs at <http://localhost:5173/Movie-Recommender/>.

If you do not configure a credential, the app opens a setup screen and asks for
your own TMDB key, which it stores in your browser. Nothing else is required to
run it.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run build` | Typecheck, then production build into `dist/` |
| `npm run preview` | Serve the built output locally |
| `npm test` | Run the unit and component tests once |
| `npm run test:watch` | Watch mode |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |

## TMDB credentials

Get a free key at <https://www.themoviedb.org/settings/api>. Either a **v4 API
Read Access Token** (sent as a bearer header) or a **v3 API key** (sent as a
query parameter) works — the client detects which you gave it.

There are three ways to supply one, and the right choice depends on who is
going to use the deployment.

### 1. Ask each visitor (default, zero secrets)

Build with no credential at all. The app shows a setup screen, the visitor
pastes their own key, and it is stored in their `localStorage` and sent only to
`api.themoviedb.org`. This is the safest option for a public static site and
needs no infrastructure. It is also what CI builds.

### 2. Build-time key — `VITE_TMDB_TOKEN`

```bash
VITE_TMDB_TOKEN=your_token npm run build
```

> **This value is inlined into the public JavaScript bundle.** Storing it as a
> GitHub Actions secret hides it from the repository, *not* from the browser —
> anyone can read it out of the deployed site. Use this only with a key you
> accept as public, and rotate it if it is abused. TMDB read keys grant read
> access to public data only, but they are rate-limited and tied to your
> account.

### 3. Proxy — `VITE_TMDB_PROXY_URL` (recommended for a public deployment)

`worker/` contains a small Cloudflare Worker that holds the token server-side,
allow-lists the endpoints this app calls, restricts CORS to your origin and
caches responses at the edge. GitHub Pages cannot run server code itself, so
this is a second (free-tier) deployment:

```bash
npx wrangler deploy worker/index.js --name cinesuggest-tmdb
npx wrangler secret put TMDB_TOKEN
npx wrangler secret put ALLOWED_ORIGIN       # https://<user>.github.io
```

Then set `VITE_TMDB_PROXY_URL` to the Worker URL. With it set, no credential is
compiled into the bundle and the Settings page says so.

See `worker/README.md` for details.

### Security notes

- `.env*` is git-ignored; only `.env.example` is committed.
- No credential is hardcoded anywhere in `src/`.
- The app has no backend of its own, no accounts and no analytics. The only
  requests it makes are to TMDB's API and image CDN, plus YouTube once you press
  play on a trailer.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and
publishes it with `actions/deploy-pages`. The workflow calls
`actions/configure-pages` with `enablement: true`, which switches the repository
from "deploy from a branch" to "GitHub Actions" on its first run — no manual
setting change is needed.

Two optional repository secrets (**Settings → Secrets and variables → Actions**)
feed the build:

- `VITE_TMDB_PROXY_URL` — the Worker URL, if you deployed one.
- `VITE_TMDB_TOKEN` — a build-time key, with the public-bundle caveat above.

With neither set, the deployed site uses the bring-your-own-key flow.

`BASE_PATH` defaults to `/Movie-Recommender/`; the workflow derives it from the
repository name. Build with `BASE_PATH=/` for a root domain.

`.github/workflows/ci.yml` runs lint, typecheck, tests and a build on every push
and pull request.

## Performance

- Responsive `srcset`/`sizes` on every TMDB image, so a 180px poster slot
  downloads a 185px file rather than a 500px one.
- Lazy loading below the fold; `fetchpriority="high"` on the hero and the first
  row.
- Reserved aspect boxes on all artwork, so nothing reflows as images arrive.
- Route-level code splitting; the framework sits in its own long-lived chunk.
  First load is roughly 115 kB gzipped including React, Router and Query.
- TanStack Query caches responses for the session, with a 24-hour window for
  reference data (genres, languages). Identical in-flight requests are collapsed
  into one fetch by the client itself.
- Search is debounced at 280ms, and in-flight requests are cancelled when a
  query is superseded.
- `preconnect` to the TMDB API and image CDN.
- Transient failures retry with exponential backoff and honour `Retry-After` on
  429; non-retryable failures (bad credential, missing title) do not retry at
  all.

## Attribution

All movie data, posters, backdrops and credits come from The Movie Database.
Streaming availability is supplied to TMDB by JustWatch.

**This product uses the TMDB API but is not endorsed or certified by TMDB.**

CineSuggest is an independent, non-commercial project with no affiliation to
TMDB, JustWatch, or any streaming service. The TMDB logo is used under TMDB's
[logo and attribution guidelines](https://www.themoviedb.org/about/logos-attribution).

## Known limitations

- **Hash URLs.** Routes look like `/#/movie/603`. GitHub Pages serves static
  files and cannot rewrite unknown paths, so `BrowserRouter` would 404 on
  refresh. Switch to `BrowserRouter` if you deploy somewhere with rewrites.
- **Library is per-browser.** There are no accounts, so your watchlist does not
  follow you between devices. Export/import is the migration path.
- **Search refinement is client-side.** TMDB's search endpoint has no sort or
  filter parameters; the genre filter and ordering on the results page apply to
  the pages already fetched, and the UI says so.
- **Where-to-watch coverage varies** by region and lags the services themselves.
- **TMDB paging caps at 500 pages**, so very broad filters cannot be scrolled to
  the end.
- Movies only — TMDB's TV endpoints are not wired up.
