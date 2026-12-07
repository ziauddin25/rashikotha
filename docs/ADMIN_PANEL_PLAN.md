# RashiKotha Personal Admin Panel — Implementation Blueprint

Status: v1 implementation plan
Branch: `feat/admin-panel` (base: `origin/main` @ `aac879a`)
Owner: single administrator (site owner)

---

## 1. Project Overview and Goals

RashiKotha is a multilingual (bn default, en, hi) horoscope web app + PWA built with
Next.js 16 (App Router, Cache Components), Prisma/PostgreSQL (Neon), Upstash Redis,
next-intl, and a Gemini-powered horoscope generation pipeline.

The Admin Panel is a **single-owner, English-only** back-office embedded in the same
Next.js app at `https://rashikotha.com/admin`. It must:

- Reuse the existing account/session system — no second auth system.
- Manage horoscope content lifecycle (view, edit, publish, unpublish).
- Monitor and safely trigger the existing AI generation pipeline.
- Show read-only Panjika/astronomy data.
- Report system health without exposing secrets.
- Record an audit trail for administrative mutations.

Non-goals for v1: multi-admin roles, public admin registration, website settings
management, editable Panjika data, horoscope translation regeneration UI beyond the
existing pipeline.

---

## 2. Architecture

### 2.1 Route layout

```
app/
  admin/
    login/page.tsx               # public admin sign-in (English only)
    (panel)/                     # route group — no URL segment
      layout.tsx                 # server-side admin guard + shell
      page.tsx                   # /admin dashboard
      horoscopes/page.tsx        # /admin/horoscopes
      horoscopes/[id]/page.tsx   # /admin/horoscopes/:id (detail + editor)
      generation/page.tsx        # /admin/generation
      panjika/page.tsx           # /admin/panjika
      health/page.tsx            # /admin/health
      activity/page.tsx          # /admin/activity
  api/
    admin/[...path]/route.ts     # all admin JSON endpoints
```

`app/admin/*` lives **outside** `app/[locale]`, so admin URLs are not localized.
`proxy.ts` (next-intl middleware) matcher is updated to exclude `admin`:

```ts
matcher: ["/((?!api|admin|_next|.*\\..*).*)"]
```

Middleware exclusion is a routing convenience only — every admin page layout and
every admin API handler independently enforces authorization.

### 2.2 Authentication and authorization

Existing primitives reused:

- `src/lib/api/auth.ts` — `jose` HS256 JWT in `rashikotha_session` cookie
  (httpOnly, secure in prod, sameSite=lax, 7-day), `sessionVersion` revocation,
  `deletedAt` soft-delete check, bcrypt password verification in `account.ts`.

New pieces:

- `src/lib/admin/auth.ts`
  - `adminUserId()` — reads `process.env.ADMIN_USER_ID` (trimmed, non-empty).
  - `getAdminSessionUser()` — server-component variant of `getAuthenticatedUser`
    that reads the session cookie via `next/headers` `cookies()`.
  - `requireAdminApi(request)` — for route handlers: returns the admin `User` or
    throws `ApiError` (401 unauthenticated, 403 authenticated-but-not-admin,
    503 `ADMIN_NOT_CONFIGURED` when `ADMIN_USER_ID` is unset).
  - `requireAdminPage()` — for server components/layouts: returns the admin user,
    `redirect("/admin/login")` when unauthenticated, renders forbidden state when
    authenticated but not the admin.
- `ADMIN_USER_ID` env var (added to `.env.example`). It is the `User.id` (cuid) of
  the single owner account. Never sent to the client; compared server-side only.
- Admin login posts to `POST /api/admin/login`, which performs the same bcrypt
  credential check as `loginAccount`, additionally requires the resolved user id to
  equal `ADMIN_USER_ID`, then issues the standard session cookie via
  `createSessionToken`/`setSessionCookie`. Non-admin credentials get `403
  ADMIN_FORBIDDEN`. Rate limited through the existing `enforceAuthRateLimit`.

### 2.3 Admin API

`app/api/admin/[...path]/route.ts` dispatches to `src/lib/api/admin.ts` (or
`src/lib/admin/*` modules) using the existing envelope helpers
(`successResponse`, `errorResponse`, `handleApiError`, `readJsonBody`, `ApiError`)
with fixed locale `"en"` for `meta.locale`. All responses carry
`Cache-Control: no-store`. `export const maxDuration = 300` to match cron routes
for generation actions.

Endpoints (all require admin except `login`):

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/admin/login` | Admin sign-in (rate-limited, public) |
| POST | `/api/admin/logout` | Clear session cookie |
| GET | `/api/admin/me` | Current admin profile for shell |
| GET | `/api/admin/overview` | Dashboard aggregates |
| GET | `/api/admin/horoscopes` | List/filter horoscope records |
| GET | `/api/admin/horoscopes/:id` | Full record detail |
| PATCH | `/api/admin/horoscopes/:id` | Edit content fields |
| POST | `/api/admin/horoscopes/:id/status` | `{ action: "publish" \| "unpublish" }` |
| POST | `/api/admin/generation/run` | `{ period, startDate?, force? }` → `generateHoroscopesForDate` |
| GET | `/api/admin/generation/logs` | Filtered `GenerationLog` list |
| GET | `/api/admin/generation/config` | Model names + env presence flags (no values) |
| GET | `/api/admin/panjika?date=` | Computed sky/panjika facts |
| GET | `/api/admin/health` | Service health checks |
| GET | `/api/admin/activity` | Audit log list |

### 2.4 Unpublish safety (critical)

Two complementary mechanisms make intentional unpublishing durable:

1. **Hold flag**: `Horoscope.heldAt DateTime?` (migration
   `20261209000000_horoscope_held_at`). Admin unpublish sets
   `status=draft` + `heldAt=now`; admin publish sets `status=published` +
   `heldAt=null`. `generateHoroscopesForDate` builds a `heldKeys` set from rows
   with `heldAt != null` and excludes those `signId:locale` pairs from
   `missing` — so normal runs, `force` runs, admin runs, and cron retries never
   regenerate or republish held records. The upsert `update` also writes
   `heldAt: null` defensively.
2. **On-demand guard**: `getHoroscopeData()` triggers `generateOnDemand` only
   when **no row exists** (`!horoscope`). Any existing row — including
   draft/held — returns `null` to the public (unpublished content never leaks;
   public API additionally filters `status=published`).

### 2.5 Cache invalidation

Public reads are cached in Redis under deterministic keys:

- `hs:{period}:{slug}:{startDate}:{locale}` — per-sign page
- `hs:list:{period}:{startDate}:{locale}` — period listing
- `v1:{locale}:horoscope:today:{date}` and `v1:{locale}:lucky:{date}` — daily rollups

`src/lib/admin/cache.ts` deletes exactly these keys (computed from the record's
period/startDate/locale/sign slug — no key scanning). For date-wide generation it
deletes all 12 signs × 3 locales plus list/today/lucky keys. Deterministic key
deletion is used instead of fragile pattern scans. Redis failures are logged and
swallowed for admin mutations (Postgres is the source of truth; `getCached` already
tolerates Redis outages after the merged fallback).

### 2.6 Audit logging

New Prisma model `AdminAuditLog` (see §5). Written by
`src/lib/admin/audit.ts#logAdminAction` for: horoscope update, publish, unpublish,
generation run. Fields never include secrets — metadata holds ids, dates, counts,
and safe error strings only.

---

## 3. UI structure

### 3.1 Shell

`app/admin/(panel)/layout.tsx` (server): `requireAdminPage()` → renders
`<AdminShell user={...}>` client component containing:

- Desktop: fixed left sidebar (240px), content area with top bar.
- Mobile: top bar with hamburger → slide-over drawer (same nav).
- Sidebar sections:
  - Header: "RashiKotha Admin" + subtitle "Personal console".
  - Nav (icons via lucide-react): Dashboard `/admin`, Horoscope Management
    `/admin/horoscopes`, AI Generation `/admin/generation`, Panjika
    `/admin/panjika`, System Health `/admin/health`, Activity Logs
    `/admin/activity`.
  - Bottom: admin email, "Visit Public Website" (`/`), Logout button.
- Active route highlighted via `usePathname()`.
- All admin pages set `robots: { index: false, follow: false }` via layout metadata.

Design: reuse `globals.css` tokens (`bg-card`, `border-border`, `text-muted-foreground`,
`bg-primary`, gold accent), existing `Button`/`Badge` primitives, tables styled with
Tailwind. English-only hardcoded strings (admin is intentionally not localized).
Light/dark via existing `next-themes`.

### 3.2 Pages

**Dashboard `/admin`** — client component fetching `/api/admin/overview`:
stat cards (signs, total/published horoscopes, today's coverage x/36, last
generation, failed generations 24h), quick-action links, recent generation activity
table, recent admin activity table, health summary badges. Loading skeleton,
error banner, empty states.

**Horoscopes `/admin/horoscopes`** — filter bar (sign select, locale, period,
status, date, search) + paginated table (sign, period, locale, date, status badge,
model, updatedAt, summary excerpt) + row click → detail. Client component.

**Horoscope detail `/admin/horoscopes/[id]`** — server page fetches id param,
client editor fetches `/api/admin/horoscopes/:id`: metadata card (sign, period,
locale, date, status, model, created/updated), editable fields
(summary, love, career, money, health, family, luckyNumber, luckyColor,
luckyColorHex, luckyDirection, advice[3], caution) validated by a zod schema
derived from `horoscopeSchema`, period-specific `content` JSON shown read-only,
preview link to the public page, publish/unpublish buttons with confirm dialog,
save → PATCH, audit history for the entity.

**Generation `/admin/generation`** — config cards (writer model, env presence
flags), run-generation form (period select, date input default today Dhaka,
force checkbox with warning), generation logs table with filters
(status/kind/locale/model/date range) + pagination + detail expand.
`GenerationLog.details` is enriched by `generate.ts` with `{period, startDate,
sign}` so logs are traceable to a date for safe retries.

**Panjika `/admin/panjika`** — date picker → `GET /api/admin/panjika?date=`
returns `calculateSkyFacts` output: Bangla date, weekday, tithi, nakshatra, moon
sign/phase/illumination, sunrise/sunset, Rahu Kal, planet table (sign, degree,
retrograde), houses. `null` values rendered as "unavailable". Read-only.

**Health `/admin/health`** — on-load `GET /api/admin/health` → cards per service:
Database (`SELECT 1`), Redis (`ping`), Gemini config (presence), Anthropic config
(presence), Resend/email config (presence), Cron secret (presence), Generation
pipeline (last log age + today's coverage), App environment (NODE_ENV, Vercel).
Statuses: operational / degraded / unavailable / not_configured / unknown.
Never returns env values.

**Activity `/admin/activity`** — audit table with filters (action, entity type,
date range) + pagination.

---

## 4. Database changes

### 4.1 New model (required for audit logging)

```prisma
model AdminAuditLog {
  id         String   @id @default(cuid())
  adminId    String
  action     String   // e.g. "horoscope.update", "horoscope.publish",
                       // "horoscope.unpublish", "generation.run"
  entityType String?  // e.g. "horoscope", "generation"
  entityId   String?  // e.g. horoscope id or "daily:2026-12-08"
  status     String   @default("success") // "success" | "failure"
  metadata   Json?
  createdAt  DateTime @default(now())

  @@index([createdAt])
  @@index([action])
  @@index([entityType, entityId])
}
```

Justification: no existing table fits (GenerationLog is AI-pipeline-scoped and
lacks actor/action semantics). Migration is additive only — no existing data
affected. Migration file is authored manually; `prisma migrate deploy` is run by
the owner at deploy time (documented in §9 manual steps).

### 4.2 Other schema changes

- `Horoscope.heldAt DateTime?` — durable hold flag for intentional unpublish
  (§2.4). Additive, nullable, backward-compatible; existing rows default to
  `NULL` (not held). Migration `20261209000000_horoscope_held_at`.
- `AdminAuditLog` — see §4.1.
- `SkySnapshot` stays unused (Panjika is computed, read-only in v1).
- No settings model (deferred).

---

## 5. Module detail

### 5.1 Horoscope management

- Data: `Horoscope` + `Sign`/`SignTranslation` (sign name per locale).
- Filters map to Prisma `where`: `signId`, `locale`, `period`, `status`,
  `startDate`, `summary contains` (insensitive).
- Edit validates with a zod object mirroring `horoscopeSchema` flat fields plus
  an optional `content` object validated by `storedPeriodContentSchema`
  (weekly/monthly/yearly period content is editable as validated JSON).
- Publish/unpublish → `status` + `heldAt` update + audit + cache invalidation.
  Held records show a "held" badge in the list and detail views.
- Permissions: admin only; every mutation audited.

### 5.2 AI generation management

- Logs: `GenerationLog` filtered by status/kind/locale/model/date.
- `POST /generation/run` → `generateHoroscopesForDate(period, startDate, {force})`
  inside the admin route (`maxDuration = 300`, same as cron). Idempotent: skips
  already-published `sign:locale` rows unless `force`. Uses existing Gemini pacing,
  retries, `reviewHoroscope`, and DB upserts — nothing bypassed.
- "Retry failed" = rerun for that period/date (pipeline fills only missing rows).
- Config endpoint returns model names + boolean env presence only.

### 5.3 Panjika (read-only)

`calculateSkyFacts(parseDateAtDhakaNoon(date))` — same computation as the public
API, richer presentation. No writes.

### 5.4 System health

Checks (all cheap, non-destructive): `db.$queryRaw SELECT 1`; `getRedis()` +
`ping()` inside try/catch (reports `not_configured` when env absent — `getRedis`
throws in production by design for rate-limit safety); env presence booleans for
`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `RESEND_API_KEY`+`EMAIL_FROM`,
`GEOCODING_API_KEY`, `CRON_SECRET`, `AUTH_SECRET`, `ADMIN_USER_ID`; last
`GenerationLog.createdAt`; today's published coverage count; `NODE_ENV`,
`VERCEL` presence.

### 5.5 Audit logging

`logAdminAction({ adminId, action, entityType, entityId, status, metadata })`.
Called after successful mutations and on caught failures (status="failure",
metadata.error = safe message). Read via `/api/admin/activity`.

---

## 6. Security checklist

- [x] `ADMIN_USER_ID` server-side only; never in client bundles or responses.
- [x] Every admin API handler calls `requireAdminApi` before any data access.
- [x] Admin layout independently guards pages; API is the real boundary.
- [x] No admin registration/promotion paths exist.
- [x] Login reuses bcrypt + rate limits; generic error for bad credentials.
- [x] `no-store` on all admin API responses; `noindex` metadata on pages.
- [x] Zod validation on every mutation body; strict objects.
- [x] Audit metadata contains no secrets/tokens/passwords.
- [x] Health endpoint exposes presence flags only.
- [x] Unpublish cannot trigger public on-demand regeneration (§2.4).
- [x] Existing public API, rate limiting, and cron auth untouched.

---

## 7. Implementation phases

1. **Foundation**: `proxy.ts` matcher, `auth.ts` session refactor,
   `admin/auth.ts`, `AdminAuditLog` schema + migration file + `prisma generate`,
   `.env.example`, `/api/admin` dispatcher + login/logout/me, login page,
   `(panel)/layout.tsx` + `AdminShell`.
2. **Dashboard**: overview aggregation + page.
3. **Generation**: logs/config/run endpoints + `generate.ts` log enrichment +
   page.
4. **Horoscopes**: list/detail/update/status endpoints + cache invalidation +
   service.ts unpublish fix + pages.
5. **Panjika**: endpoint + page.
6. **Health + Activity**: endpoints + pages.
7. **QA**: unit tests, `pnpm test/lint/typecheck/build`, doc checklist update.

---

## 8. Testing requirements

Unit tests (vitest, existing `tests/unit` patterns, mocked `db`):

- `admin-auth`: `requireAdminApi` — no session → 401, wrong user → 403, missing
  `ADMIN_USER_ID` → 503, match → user returned.
- `admin-activity/audit`: `logAdminAction` writes expected row shape.
- `admin-horoscopes`: update validation rejects bad payloads; status transitions
  publish/unpublish call cache invalidation.
- `admin-cache`: deterministic key deletion for daily/weekly/monthly/yearly.
- `admin-health`: env-absent → `not_configured`; db failure → `unavailable`.
- Service regression: `getHoroscopeData` does not call generation when a
  non-published row exists.

Manual verification: `pnpm dev`, create/login admin account, set `ADMIN_USER_ID`,
exercise each page; `pnpm build` must pass.

---

## 9. Manual steps required from owner

1. Apply migrations: `pnpm db:deploy` (or `pnpm db:migrate` in dev) — adds
   `AdminAuditLog` table and `Horoscope.heldAt` column (both additive).
2. Set `ADMIN_USER_ID=<User.id cuid>` in Vercel env (find via
   `SELECT id FROM "User" WHERE email='…'` or the account page after login —
   never paste secrets into chat).
3. Ensure `AUTH_SECRET`, `DATABASE_URL`, `CRON_SECRET`, Upstash vars remain set.

---

## 10. Completion checklist

- [x] Branch `feat/admin-panel` created from `origin/main@aac879a`
- [x] This document reviewed
- [x] Phase 1–6 implemented
- [x] `pnpm test` / `lint` / `typecheck` / `build` pass
- [x] Audit log covers all admin mutations
- [x] Unpublish hold verified (no auto-regeneration — `generateOnDemand` only fires when no row exists)
- [x] No secrets in client or responses
- [x] Final report delivered; no push/merge/deploy

---

## 11. Users & Analytics modules (added)

### Routes

- `/admin/users` — stats cards, 30-day registration chart, searchable/filterable/paginated user table.
- `/admin/users/[id]` — account detail + delete/restore actions.
- `/admin/analytics` — GA4 dashboard: overview cards, traffic-over-time, new-vs-returning, top pages, RashiKotha section/sign/language breakdowns, country/city/device/browser/OS/language/source/medium tables.

### APIs (all behind `requireAdminApi`, `no-store`, zod-validated)

- `GET /api/admin/users/stats`, `GET /api/admin/users`, `GET /api/admin/users/:id`, `POST /api/admin/users/:id/actions` (`delete`|`restore`).
- `GET /api/admin/analytics/status`, `GET /api/admin/analytics/overview|pages|breakdowns?from&to`.

### Database

- `User.lastLoginAt DateTime?` — set on successful login (`loginAccount` + `adminLogin`). Migration `20261210000000_user_last_login_at` (additive).
- User delete = soft delete (`deletedAt` + `sessionVersion+1` → immediate session invalidation). Self-delete forbidden. No role/suspend fields exist; role management and suspension are deferred.

### Analytics provider

- GA4 Data API (`analyticsdata.googleapis.com/v1beta …:runReport`) via service-account JWT (jose RS256 → OAuth2 token, cached). Server-side only.
- Env: `GA4_PROPERTY_ID`, `GA4_CLIENT_EMAIL`, `GA4_PRIVATE_KEY` (PEM, `\n` escapes). Missing → status endpoint reports `configured:false`; UI shows setup steps. Abstraction point: `src/lib/admin/analytics.ts` (`analyticsStatus`, `runReport` wrappers) can host additional providers.
- Privacy: aggregated GA4 dimensions only; no IPs/fingerprinting; admin sees provider-reported geo at country/city granularity GA4 provides.

### Testing

`tests/unit/admin-users.test.ts` — query validation, self-delete guard, soft-delete/restore semantics, audit writes, field privacy (no passwordHash/tokens selected), analytics config status, range validation.
