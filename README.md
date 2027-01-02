# Sumi — Track & Explore New Anime

> **墨** — Explore anime with a calm, warm, editorial UI.

Sumi is a full-stack portfolio project for browsing and discovering anime:
home spotlight, filtered browse, airing schedule, and anime detail pages — powered
by [AniList](https://anilist.co) live data, with fast partial search backed by
Supabase and an openly licensed offline catalog.

**Live demo:** [_(Sumi * Track & Explore New Anime)_](https://sumi-xi.vercel.app/)

Full product plan: [`docs/project-brief.md`](prob not gonna deploy it.)

## Features (Phase 1)

- **Home** — hero carousel (8 popular shows that started in the last six months), Airing / Trending / Upcoming rows
- **Browse** — genre, format, status, season, year, sort + infinite scroll
- **Search** — partial/fuzzy title match (type `daemon` → *Daemons of the Shadow Realm*)
- **Schedule** — next 7 days, local time, episode countdowns
- **Detail** — synopsis, score (0–10), trailer, links, relations
- **About** — stack, credits, architecture notes

## Tech stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS v4, warm-dark editorial theme |
| Browse / detail / schedule | AniList GraphQL + `graphql-codegen` |
| Search index | Supabase Postgres + `pg_trgm` |
| Search catalog source | [anime-offline-database](https://github.com/manami-project/anime-offline-database) (ODbL 1.0) |
| Client state | TanStack Query (search, browse pagination) |
| UI | Radix / shadcn-style `Select` for filters |
| Tests | Vitest |

## Architecture

```text
Browser
  ├─ Server pages (home, browse, detail, schedule, about)
  │     └─ AniList client → GraphQL (cached with revalidate)
  │
  ├─ /api/browse → AniList (filters, infinite scroll)
  │
  └─ /api/search → Supabase (trigram index)
                        ▲
                        │ npm run sync (manual — offline dataset bulk load)
                        │ /api/sync (weekly AniList top-up, Vercel Schedule)
              anime-offline-database (ODbL) + newest AniList ids
```

**Why two data sources?**

- **AniList** — live, rich media for browse and detail. All calls go through
  `src/lib/anilist/client.ts` (throttle + `429` backoff). The browser never hits
  AniList directly.
- **Offline dataset + Supabase** — AniList search only matches whole words. Sumi
  does **not** bulk-copy the AniList API (their terms prohibit hoarding). Instead,
  `scripts/sync-anime.ts` downloads the
  [anime-offline-database](https://github.com/manami-project/anime-offline-database)
  release and upserts ~20k titles (with AniList IDs) into Postgres — run
  **manually** when you want a full refresh. `src/lib/sync/gaps.ts` runs
  **weekly** (Vercel Schedule): it adds every anime newer than the newest one stored
  (so nothing is skipped even after a long pause) and re-checks entries still
  missing a year — ~3 API calls/week.
  Hybrid search still falls back to live AniList when the index misses a query.
  Detail pages load live from AniList when you click a result.

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/nilvaes/sumi.git
cd sumi
npm install
```

### 2. Environment variables

```bash
cp .env.example .env.local
```

| Variable | Required | Notes |
|----------|----------|--------|
| `ANILIST_API_URL` | No | Defaults to `https://graphql.anilist.co` |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes (for search) | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes (for search) | Publishable / anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (for sync) | Server-only — never commit |
| `SUPABASE_DB_PASSWORD` | Optional | Only for direct DB admin |

### 3. Supabase setup (search)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the full [`supabase/schema.sql`](supabase/schema.sql)
   (tables, `pg_trgm` index, `search_anime()` function, RLS policies). The file is
   idempotent, so re-running it is safe.
3. Fill Supabase keys in `.env.local`.

**Existing projects:** apply new files in [`supabase/migrations/`](supabase/migrations)
in order (SQL Editor or `supabase db push`) instead of re-running the full schema.

### 4. Sync the search catalog

**First time** (or when you want a full ~20k refresh):

```bash
npm run sync
```

Downloads the latest offline dataset release and adds/updates anime with AniList
IDs (~1 minute). It never empties the table: anime the dataset doesn't have yet
(the newest ones from the weekly AniList top-up) are kept, AniList's own values
win over the dataset's, and titles the dataset tags as adult are removed. Safe to
re-run any time. Preview first with `npm run sync -- --dry-run` (writes nothing).

**Ongoing** — newest titles are added automatically each week via
[AniList gap-fill](#automated-weekly-gap-fill). You can also run locally:

```bash
npm run sync:gaps
```

### 5. Run locally

```bash
npm run dev    # http://localhost:3000
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run sync` | Full search index refresh from offline dataset (manual) |
| `npm run sync:gaps` | Upsert missing newest anime from AniList (runs weekly on Vercel) |
| `npm run codegen` | Regenerate typed GraphQL after editing `queries.ts` |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm test` | Vitest |

## Deploy to Vercel

You need a [Vercel](https://vercel.com) account (free tier is fine) and your repo on GitHub.

### Step 1 — Push code to GitHub

If the project is not on GitHub yet:

```bash
git add .
git commit -m "Prepare Sumi for deploy"
git push -u origin main
```

### Step 2 — Import on Vercel

1. Go to [vercel.com/new](https://vercel.com/new).
2. **Import** your `sumi` GitHub repository.
3. Framework preset should detect **Next.js** automatically.
4. Leave build command as `npm run build` and output as default.

### Step 3 — Environment variables

In the Vercel project → **Settings → Environment Variables**, add the same keys as
`.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — a Supabase **secret** key (`sb_secret_…`), **required at
  runtime** for Settings → Delete account and the weekly `/api/sync` schedule (server-only;
  never prefix it with `NEXT_PUBLIC_`)
- `NEXT_PUBLIC_SITE_URL` — your production URL; used as the OAuth / magic-link
  redirect origin in production
- `ANILIST_API_URL` (optional)
- `CRON_SECRET` — any long random string (e.g. `openssl rand -hex 32`). Vercel sends
  it to the daily `/api/keepalive` schedule (`vercel.json`), which pings Supabase so the
  free-tier project doesn't pause after a week of inactivity, and to the weekly
  `/api/sync` schedule. Without it both routes return 401 and do nothing.

Apply to **Production** (and Preview if you want PR previews to work with search).

### Step 4 — Deploy

Click **Deploy**. Vercel builds and gives you a URL like `sumi-xxx.vercel.app`.

### Step 5 — After first deploy

1. Confirm **search** works (Supabase schema must already be applied).
2. If search is empty in production, run `npm run sync` locally with production
   Supabase keys in `.env.local`, or add a one-off sync from your machine.
3. Add the live URL to this README (`Live demo:` line above).

### Custom domain (optional)

Vercel → Project → **Settings → Domains** → add your domain and follow DNS instructions.

## Performance & cold starts

Sumi is deployed on Vercel's serverless platform. A few things worth knowing:

- **Cold starts** — after a period of no traffic, the first request wakes the
  serverless function and fetches fresh AniList data, so the initial load can
  take a second or two. This is normal for serverless and not a bug.
- **Warm navigation** — once warm, the app feels fast: routes stream a skeleton
  immediately (`loading.tsx` + Suspense), anime links are prefetched on hover,
  and AniList reads are cached with a `revalidate` window, so repeat visits are
  near-instant.
- **AniList rate limits** — all AniList traffic is funneled through one
  server-side client (`src/lib/anilist/client.ts`) with request spacing and
  `429` backoff, so navigation patterns never blow the upstream budget.

## Automated weekly gap-fill

Newest anime are topped up every Monday by a Vercel Schedule (`vercel.json`) that calls
`/api/sync`. It needs `CRON_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel. To
run it now or see past runs: Vercel → project → **Observability → Schedules →
weekly-sync** (**Run Schedule**).

A GitHub Action ([`.github/workflows/sync.yml`](.github/workflows/sync.yml)) does the
same as a backup and on demand (**Run workflow**). GitHub turns its schedule off after
60 days without commits, which is why it isn't the main one.

The full offline-dataset refresh (`npm run sync`) is **manual** — run locally
when you want titles/synonyms refreshed from manami. Both scripts accept
`-- --dry-run` to report what they would change without writing anything.

For the backup, set these as **GitHub repository secrets**
(Settings → Secrets and variables → Actions → New repository secret):

| Secret | Value |
|--------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | A Supabase **secret** key (`sb_secret_…`; server-only) |

The secret key lives only in Vercel's and GitHub's encrypted settings and is never
committed. To run the backup manually, open **Actions** → **Weekly AniList gap-fill**
→ **Run workflow**, or run `npm run sync:gaps` locally.

## Roadmap

- **Phase 1:** browse/discover — **shipped**
- **Phase 2:** AniList OAuth — personal lists (watching / completed / planning)
- **Phase 3:** richer calendar, stats & insights

## Credits

- Anime data from [AniList](https://anilist.co). Sumi is unofficial and not
  affiliated with AniList.
- Search index from
  [anime-offline-database](https://github.com/manami-project/anime-offline-database)
  by [manami-project](https://github.com/manami-project) — Open Database License
  (ODbL) 1.0.
