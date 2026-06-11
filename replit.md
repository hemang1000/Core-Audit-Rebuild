# Ping Monitor

A production-ready SaaS platform for monitoring domains, IPs, websites, APIs, SSL certificates, and server availability. Real-time alerts, incident tracking, billing, and an AI assistant.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/ping-monitor run dev` — run the frontend (port 20093)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Required env vars

- `DATABASE_URL` — Postgres connection string (auto-provisioned)
- `SESSION_SECRET` — auto-provisioned
- `CLERK_PUBLISHABLE_KEY` — set by Auth pane
- `CLERK_SECRET_KEY` — set by Auth pane
- `VITE_CLERK_PUBLISHABLE_KEY` — set by Auth pane
- `VITE_CLERK_PROXY_URL` — set by Auth pane

## Optional env vars (features degrade gracefully without them)

- `RESEND_API_KEY` — Resend email alerts (offline/recovery notifications)
- `RESEND_FROM_EMAIL` — sender address (defaults to alerts@pingmonitor.app)
- `RAZORPAY_KEY_ID` — Razorpay payment integration
- `RAZORPAY_KEY_SECRET` — Razorpay payment integration
- `RAZORPAY_WEBHOOK_SECRET` — Razorpay webhook verification

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite, Tailwind CSS, shadcn/ui, Recharts, Wouter, Clerk auth
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Auth: Clerk (managed via Replit Auth pane)
- Payments: Razorpay
- Email alerts: Resend
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source-of-truth API contract
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod schemas for request validation
- `lib/db/src/schema/` — Drizzle ORM table definitions (source of truth for DB)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/monitor.ts` — background monitoring engine
- `artifacts/api-server/src/lib/email.ts` — Resend email notifications
- `artifacts/api-server/src/lib/plans.ts` — subscription plan definitions
- `artifacts/ping-monitor/src/pages/` — React page components
- `artifacts/ping-monitor/src/App.tsx` — Clerk + Wouter routing setup

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed React Query hooks + Zod validators
- Monitoring runs in-process on a 30-second scheduler tick; checks each host whose interval has elapsed
- JIT user provisioning: users table populated on first `/api/users/me` call after Clerk auth
- Razorpay: order created server-side → client opens SDK checkout → server verifies HMAC signature
- Email alerts: non-blocking fire-and-forget (failures are logged, not thrown)

## Product

- **Dashboard**: uptime charts, response time analytics, active incident feed
- **Hosts**: monitor HTTP/HTTPS, APIs, SSL certs, port checks, ping/DNS
- **Incidents**: automatic incident creation on offline detection, manual/auto resolution
- **Reports**: generate daily/weekly/monthly uptime reports (JSON/CSV)
- **Billing**: Free (10 hosts), Pro ₹500/mo (50 hosts), Business ₹1000/mo (100 hosts), Enterprise
- **AI Assistant**: rule-based natural language queries about infrastructure status
- **Admin Panel**: user management, platform stats, suspend users

## Plans

| Plan       | Price     | Hosts |
|------------|-----------|-------|
| Free       | ₹0        | 10    |
| Pro        | ₹500/mo   | 50    |
| Business   | ₹1000/mo  | 100   |
| Enterprise | Contact   | ∞     |

## User preferences

- Payments via Razorpay (not Stripe)
- Email alerts via Resend
- Dark monitoring aesthetic: deep navy/slate with emerald green status indicators

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Always run `pnpm run typecheck:libs` after changing anything in `lib/*` before typechecking artifacts
- Always run `pnpm --filter @workspace/db run push` after changing schema files
- Orval generates `<OperationIdPascal>Params` for path-param endpoints — avoid collisions with types/ by not having two exports with the same name; move path-param endpoints to query-param style if needed
- Clerk proxy middleware must be mounted BEFORE `express.json()` in app.ts

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
