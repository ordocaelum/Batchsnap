# BatchSnap 🏗️

Mobile-first micro-SaaS for independent concrete contractors: log a pour on-site
in under a minute, capture environment telemetry automatically, and dispatch a
locked, legally defensible **Municipal Pour Log** PDF straight to the city
inspector's inbox.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend & API | Next.js (App Router, TypeScript, Tailwind CSS v4) |
| UI | Lucide icons, high-contrast mobile-first design |
| Backend & DB | Supabase (PostgreSQL + RLS, Auth, Storage) |
| PDF generation | PDFKit (server-side, streamed to buffer) |
| Payments | Stripe Hosted Checkout (pay-per-project credits) |
| Email | Resend transactional delivery with PDF attachment |

## How it works

1. **Dashboard (Module A)** — the contractor sees their project ledger credit
   balance, buys credits ($9 single / $35 five-pack via Stripe), and taps
   **➕ Initiate New Site Pour Log**. Entering the inspector's email mints a
   unique mobile capture URL for that job record (`/capture/[sessionId]`).
2. **On-site capture (Module B)** — on the phone, the contractor scans the
   paper plant ticket with the rear camera (`capture="environment"`), then
   fills the 2-field form: *Design Mix Code* and *On-Site Water Added (gal)*.
3. **Lock and Dispatch (Module C)** — the browser pins GPS coordinates, then
   the backend engine captures an Open-Meteo weather snapshot (temp °F,
   humidity %, wind mph), archives the raw ticket photo in the public
   `ticket-scans` bucket, and writes the immutable `pour_logs` row.
4. **PDF dispatch (Module D)** — `/api/dispatch-log` compiles the official
   **Municipal Pour Record & Field Compliance Log** PDF (material audit,
   curing telemetry, embedded ticket scan) and emails it to the inspector via
   Resend, then flips `is_dispatched` and burns one ledger credit. If any step
   fails, the credit is automatically refunded.

## Setup

### 1. Supabase

Create a project at [supabase.com](https://supabase.com), then run
[`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor. It creates:

- `pour_logs` (RLS + indexes) — the immutable municipal record
- `pour_sessions` — pre-capture job records behind each unique URL
- `contractor_profiles` — credit balances with service-role-only mutation
  functions (`add_credits`, `consume_credit`) and an auto-provisioning trigger
- the public `ticket-scans` storage bucket + policies

Enable **Email** auth (email + password) in Authentication → Providers.

### 2. Stripe

Create a webhook endpoint pointing at `{APP_URL}/api/stripe/webhook`,
subscribed to `checkout.session.completed`, and note the signing secret.
Prices are defined inline (`price_data`) — no dashboard products required.

### 3. Resend

Verify your sending domain and note the API key.

### 4. Environment & run

```bash
cp .env.example .env.local   # fill in every value
npm install
npm run dev
```

For local Stripe testing:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## Project layout

```
supabase/schema.sql               Database, RLS, functions, storage bucket
src/middleware.ts                 Session refresh + route guarding
src/app/page.tsx                  Landing
src/app/login/page.tsx            Contractor auth (Supabase)
src/app/dashboard/page.tsx        Module A — ledger, credits, job launcher
src/app/capture/[sessionId]/      Module B — mobile on-site capture UI
src/app/api/pour-sessions/        Job record creation (unique capture URL)
src/app/api/checkout/             Stripe Hosted Checkout session
src/app/api/stripe/webhook/       Credit fulfillment
src/app/api/dispatch-log/         Modules C+D — telemetry, PDF, dispatch
src/lib/weather.ts                Open-Meteo snapshot (exact JSONB schema)
src/lib/pdf.ts                    PDFKit "Municipal Pour Log" compiler
src/lib/email.ts                  Resend transactional router
src/components/                   TicketCamera, CaptureInterface, ledger, CTAs
```

## Security notes

- Every table has Row-Level Security; contractors can only touch their own
  rows. Credit balances are read-only from the client — mutations go through
  `security definer` functions callable only with the service-role key.
- The dispatch pipeline burns the credit atomically first and refunds on any
  failure, so a race can never dispatch two logs on one credit.
- Dispatched logs are never updated or deleted by the app; the PDF is
  generated from the persisted row at dispatch time.
