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

## Deployment

The project is compatible with Vercel. Configure the environment variables in the Vercel project, provision PostgreSQL and Upstash Redis, and deploy the `main` branch.
