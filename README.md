# Rashikotha

Rashikotha is a multilingual horoscope and astrology platform built with Next.js, TypeScript, Prisma, and Tailwind CSS.

## Languages

- Bangla (default): `/`
- English: `/en`
- Hindi: `/hi`

## Development

```bash
corepack pnpm install
cp .env.example .env
corepack pnpm dev
```

Open `http://localhost:3000`.

## Quality checks

```bash
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm build
```

## Environment

Copy `.env.example` and configure the database, Redis, AI, authentication, notification, geocoding, and public site settings before enabling integrations.

## REST API

The Bangla-first REST API is available at `/api/v1`; localized developer documentation is at `/{locale}/developers`, and the OpenAPI 3.1 document is at `/api/v1/openapi.json`.

- Public endpoints include signs, horoscopes, panjika, sky facts, dreams, glossary, compatibility, and birth-chart calculations.
- Add `?lang=bn`, `?lang=en`, or `?lang=hi` to select a response language. Bangla is the default.
- Public callers may use an `X-API-Key`; create keys from an authenticated account. Keys are stored as hashes and shown only once.
- Account and Jyotishi chat endpoints use an HttpOnly session cookie. Set `AUTH_SECRET` to a random secret of at least 32 characters.
- Upstash Redis is required in production for shared API rate limits and public response caching. Local development uses in-memory rate limits and skips Redis caching when Redis is not configured.
- The Kundli endpoint calculates from the submitted birth details without storing them. Jyotishi chat requires `ANTHROPIC_API_KEY`.

The default limits are 60 requests per IP per minute, 100 requests per free API key per day, and 20 Jyotishi chat requests per account per day. Account notification subscription records are stored for later delivery integration.

## Astrology pages

The localized web app includes zodiac and daily-horoscope pages, compatibility matching, a date-selectable Dhaka panjika and moon view, and a birth-chart calculator. Published horoscope, compatibility, and lucky details require the PostgreSQL database to be migrated and seeded; the Kundli calculator and sky pages use the local astronomy calculations. Birth-place suggestions use Geoapify's Address Autocomplete API; set `GEOCODING_API_KEY` in the server environment. The key stays server-side, while latitude, longitude, and timezone can still be entered or adjusted manually.

The app can be installed from a supported browser when served over HTTPS. Its service worker caches public pages after they are visited and provides a multilingual offline fallback; API responses and account, settings, and chat pages are excluded from the cache. On iOS, use Share → Add to Home Screen.

Account pages support registration, sign-in, account deletion, and one-time API-key creation. Jyotishi chat streams AI responses for signed-in users and requires `ANTHROPIC_API_KEY`; conversations are not stored.

## Database

```bash
corepack pnpm db:generate
corepack pnpm db:migrate
corepack pnpm db:seed
```

Set `DATABASE_URL` to a PostgreSQL connection string before running migrations or seed data. The seed creates 12 zodiac signs with three translations, 60 dreams, 50 glossary terms, 15 FAQs, and all 144 zodiac compatibility pairs.

## Astronomy

The pure functions in `src/lib/astro` calculate geocentric planetary longitudes, Lahiri sidereal positions, tithi, nakshatra and pada, lunar phase, weekday, sunrise/sunset, Rahu Kal, and Bangla calendar dates for Dhaka. `calculateSkyFactsBySign` returns shared astronomical facts with a Whole Sign house map for each zodiac sign. Run `corepack pnpm test` for unit coverage.

## Horoscope generation

Set `GEMINI_API_KEY` and `DATABASE_URL` before using horoscope generation. The writer uses Google's official GenAI SDK and `AI_MODEL_WRITER` (defaults to `gemini-3.1-flash-lite`), returns schema-constrained JSON, validates content, reviews safety and repeated openings, and retries rejected drafts at most twice. Rate limits, timeouts, and temporary Gemini service/network failures receive up to two delayed retries; authentication, permission, and other non-retryable API errors stop immediately. English and Hindi are adapted from the reviewed Bangla source while preserving its ratings and lucky details. Planet positions and other sky facts continue to come only from the local astronomy engine; Gemini receives those facts as input and does not calculate them. Google no longer serves the Gemini 2.5 Flash-Lite model to new API projects (HTTP 404). The default `gemini-3.1-flash-lite` supports structured JSON output on the free tier; requests are paced to stay within the free-tier limit. If your project cannot access it, set `AI_MODEL_WRITER` to another model enabled for that project. `ANTHROPIC_API_KEY` remains required only for signed-in Jyotishi chat.

Run a single daily generation or a bounded date backfill manually:

```bash
corepack pnpm generate:daily [YYYY-MM-DD]
corepack pnpm generate:backfill <start YYYY-MM-DD> <end YYYY-MM-DD>
```

Both scripts are idempotent: they skip already-published `sign:locale` records and generate only missing ones, so a failed run can be safely retried. A successful run of all 12 signs produces 36 localized records (Bangla, English, Hindi) and reports how many were generated versus skipped. Add `--force` to overwrite existing records for the requested dates, for example `corepack pnpm generate:daily 2026-12-04 --force`. Requests are paced at one Gemini call every 4 seconds to stay within the free-tier rate limit; 429, timeout, network, and 5xx responses are retried with backoff, while non-retryable API errors stop immediately.

Vercel cron routes use UTC schedules corresponding to 00:30 Asia/Dhaka and require `Authorization: Bearer $CRON_SECRET`. The daily cron generates only the current Dhaka date at each run; weekly runs on Monday, monthly on the first, and yearly on January 1 and Pohela Boishakh (April 14). Manual backfills are limited to 31 days.

On a self-hosted Node server, daily PNG cards are saved to `public/daily-cards/YYYY-MM-DD` (12 sign cards plus `overview.png`). The app creates them shortly after startup and at 00:45 Asia/Dhaka; the homepage also ensures the current set after a request. After a successful refresh, older date folders are removed. To generate or refresh a set manually while the app is running, use `corepack pnpm generate:cards [YYYY-MM-DD] [--force]`. This local-folder job is disabled on Vercel because serverless filesystem writes are not persistent.

## Deployment

The project is compatible with Vercel. Configure the environment variables in the Vercel project, provision PostgreSQL and Upstash Redis, and deploy the `main` branch.
