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

## Database

```bash
corepack pnpm db:generate
corepack pnpm db:migrate
corepack pnpm db:seed
```

Set `DATABASE_URL` to a PostgreSQL connection string before running migrations or seed data. The seed creates 12 zodiac signs with three translations, 60 dreams, 50 glossary terms, 15 FAQs, and all 144 zodiac compatibility pairs.

## Astronomy

The pure functions in `src/lib/astro` calculate geocentric planetary longitudes, Lahiri sidereal positions, tithi, nakshatra and pada, lunar phase, weekday, sunrise/sunset, Rahu Kal, and Bangla calendar dates for Dhaka. `calculateSkyFactsBySign` returns shared astronomical facts with a Whole Sign house map for each zodiac sign. Run `corepack pnpm test` for unit coverage.

## Deployment

The project is compatible with Vercel. Configure the environment variables in the Vercel project, provision PostgreSQL and Upstash Redis, and deploy the `main` branch.
