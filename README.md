# Elegant Massage — Frontend Shell

Theme 3: **Midnight Sapphire & Soft Rose Gold**. Responsive Next.js shell for the customer booking experience, admin operations console and therapist portal.

## Run locally (full stack)

```bash
npm install
cp .env.example .env.local
npm run api:start    # builds + starts the API on :4000
npm run dev          # starts the web app on :3000
```

Open `http://localhost:3000`. The API base URL comes from `NEXT_PUBLIC_API_URL`.

**Demo credentials**
- Customer: phone `081234567890` → OTP code is returned in the API response in development.
- Admin: `admin@elegant.local` / `admin123`
- Therapist: `t1@elegant.local` / `therapist123`

The API seeds a SQLite database at `data/elegant.sqlite` on first boot (services, therapists, schedules, a global commission rule and sample completed history). Delete that file to reset.

> **Local dev deviation from the original spec:** the API uses Node 24's built-in `node:sqlite` instead of PostgreSQL because no Docker/Postgres is available in this environment. The SQL is standard and the data-access layer is isolated in `server/src/common/db.ts`, so it can be swapped to Postgres/Drizzle without touching the modules or algorithms.

Routes:

| Portal | Paths |
|---|---|
| Customer | `/`, `/services`, `/therapists`, `/booking`, `/bookings`, `/login` |
| Admin | `/admin/dashboard`, `/admin/bookings`, `/admin/therapists`, `/admin/reports`, `/admin/payouts`, `/admin/finance/commission-rules`, `/admin/settings` |
| Therapist | `/therapist/dashboard`, `/therapist/bookings`, `/therapist/schedule`, `/therapist/earnings`, `/therapist/payouts`, `/therapist/profile` |

## Commands

```bash
npm run build       # production web build
npm run api:build   # compile the NestJS API
npm run api:start   # compile + start the API
npm run api:dev     # start the API via ts-node
npm run test        # 41 unit tests (Vitest): brand, UI primitives, all six algorithms
npm audit --omit=dev
```

## API surface (`/api/v1`)

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/otp/request`, `/auth/otp/verify`, `/auth/staff/login`, `GET /auth/me` |
| Catalog | `GET /services`, `/services/:id`, admin create/toggle |
| Therapists | `GET /therapists`, `/therapists/:id`, `/therapists/:id/availability`, `/:id/reviews`, admin status/schedules/performance |
| Bookings | `POST /bookings/quote`, `POST /bookings`, `GET /bookings`, `/:code`, cancel, review, admin assign/start/complete/no-show |
| Payments | `POST /webhooks/midtrans` (HMAC-verified), `POST /dev/payments/:orderId/settle` (dev only), `GET /admin/payments` |
| Finance | `/admin/finance/ledger`, `/commission-rules`, `/expenses`, `/earnings`, `/payout-batches` (+ approve/mark-paid), `/therapist/finance/summary|earnings|payouts` |
| Reports | `GET /admin/dashboard/summary`, `/admin/reports/summary`, `/admin/reports/export` (CSV), `/admin/audit-logs` |

All state-changing endpoints validate with strict Zod schemas, enforce RBAC + ownership, and use parameterized SQL. Money is integer IDR; commission and payout logic lives in `server/src/core/algorithms`.

## Rebranding for a different client

Brand identity is build-time configuration. All visible product names, taglines, logos, contact details and the document title come from `src/config/brand.ts` and `NEXT_PUBLIC_BRAND_*` variables. **No product name is hardcoded in components.**

1. Copy `.env.example` to `.env.local`.
2. Change `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_BRAND_SHORT_NAME`, `NEXT_PUBLIC_BRAND_TAGLINE`, `NEXT_PUBLIC_BRAND_LEGAL_NAME`, `NEXT_PUBLIC_BRAND_CITY`, support contact details and `NEXT_PUBLIC_SITE_URL`.
3. Replace the assets in `public/brand/` (`logo-light.svg` for dark surfaces, `logo-dark.svg` for light surfaces, `favicon.svg`, `og-image.svg`). If assets are missing, `BrandMark` falls back to a serif text wordmark.
4. Rebuild and redeploy: `npm run build && npm run start`. Build-time config requires a rebuild to take effect.
5. Verify: browser tab title, customer header/footer, admin sidebar, therapist header, PWA/manifest metadata (when added), favicon, report/PDF headers once the backend is wired.

Guardrail — no hardcoded brand strings outside the config:

```bash
grep -R "Elegant Massage\|Bromassage\|Luxe" src --include="*.tsx" --include="*.ts" | grep -v "src/config/brand"
```

The backend should read the same values from non-public `BRAND_NAME` / `BRAND_LEGAL_NAME` env variables for receipts, OTP SMS templates and report headers.

## Design system

- Tokens: `src/app/globals.css` — the only place hex values appear.
- Tailwind mapping: `tailwind.config.ts`.
- Primitives: `src/components/ui/**` (Button, Card, Badge, Tabs, Field, DataTable, Modal, StatCard, Avatar, Rating, Price, EmptyState, Skeleton, SectionHeader).
- Shells: `src/components/layout/**` (customer header/footer, admin sidebar shell, therapist shell).

Accessibility notes: Rose Gold is used as a fill with **Midnight Sapphire text** (~7:1 contrast), never as small white text. Financial figures use `font-variant-numeric: tabular-nums`. Tabs support Arrow/Home/End keys; modals support Escape; `prefers-reduced-motion` is respected.

## Integrated scope

Theme 3 design system, all three role portals, and a working NestJS API with OTP/staff auth, catalog, therapist availability, booking lifecycle, simulated Midtrans settlement, append-only ledger, commission rules, earnings, weekly payout batches and CSV reporting. `src/data/mock.ts` remains only for a few non-critical display fallbacks.

**Not yet production-ready:** live Midtrans credentials/webhook deployment, real SMS/OTP provider, S3 photo storage, Redis rate limiting, BullMQ async report jobs, gitleaks/CI pipeline, and the OWASP/IDOR end-to-end suite.
