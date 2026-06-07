# Feedback Board — multi-tenant feedback SaaS

A production-quality, multi-tenant **feedback board** (a mini [Canny](https://canny.io) / [Featurebase](https://featurebase.app) clone). Companies create boards, users submit and upvote feature requests, and admins manage status — with **live realtime updates** and **Stripe-gated plans**.

Built with **Next.js (App Router) · Supabase (Auth + Postgres + RLS + Realtime) · Stripe · Tailwind + shadcn/ui**.

---

## ✨ Features

- **Multi-tenant** — every company's data is isolated at the database layer with Row-Level Security.
- **Public boards** — anonymous visitors can browse and see vote counts; signed-in users post and upvote.
- **Accurate voting** — one vote per user per post (DB constraint), with `vote_count` kept correct by a Postgres trigger. The client never writes the count.
- **Realtime** — upvotes and status changes stream live across open tabs via Supabase Realtime.
- **Admin controls** — board owners change post status (only owners can, enforced by RLS + a DB trigger), delete posts/comments, and manage board settings.
- **Stripe billing** — Free plan = 1 board; Pro = unlimited. Checkout + webhook + Billing Portal. The board limit is enforced **server-side**.
- **Comments** + a public **changelog** (`/b/[slug]/changelog`) listing shipped (`done`) posts.
- Clean, responsive UI with loading/empty/error states throughout.

---

## 🧱 Tech & structure

```
app/
  (auth)/            login, signup, auth server actions
  api/stripe/webhook route handler — flips plan on checkout
  b/[slug]/          public board: feed, voting, submit, realtime
    [postId]/        post detail + comments
    changelog/       shipped posts
  dashboard/         board list, create/settings, billing
  page.tsx           landing
  pricing/           pricing + upgrade
components/ui/        shadcn/ui primitives
lib/
  supabase/          client (browser), server (RLS), admin (service-role), middleware
  stripe.ts          lazy Stripe client
  board.ts, data.ts  server data helpers
  types.ts, utils.ts
supabase/schema.sql  ← run this in the Supabase SQL editor
middleware.ts        refreshes session, protects /dashboard
```

Three Supabase clients, by trust level:
- `lib/supabase/client.ts` — browser, anon key, **RLS applies** (Realtime, client reads).
- `lib/supabase/server.ts` — server components / actions, acts as the signed-in user, **RLS applies**.
- `lib/supabase/admin.ts` — **service role, bypasses RLS**, server-only, used **only** by the Stripe webhook.

---

## 🚀 Setup

### Prerequisites
- Node.js 18.18+ (tested on 22)
- A [Supabase](https://supabase.com) account
- A [Stripe](https://stripe.com) account (test mode is fine)

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Create the Supabase project + schema

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the entire contents of [`supabase/schema.sql`](supabase/schema.sql), and **Run**. This creates all tables, RLS policies, the `vote_count` trigger, the status-guard trigger, and the Realtime publication.
3. (Recommended for quick local testing) **Authentication → Providers → Email**: turn **off** "Confirm email" so signups log in immediately. With it on, the app still works — users confirm via email, and their company is provisioned on first dashboard load.
4. Copy your keys from **Project Settings → API** into `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` → Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → `anon` `public` key
   - `SUPABASE_SERVICE_ROLE_KEY` → `service_role` key (**secret** — server only)

### 3. Set up Stripe

1. In the Stripe dashboard (test mode): **Products → Add product**. Create a **recurring** price (e.g. $12/month). Copy the **Price ID** (`price_…`) → `STRIPE_PRO_PRICE_ID`.
2. **Developers → API keys**: copy the **Secret key** (`sk_test_…`) → `STRIPE_SECRET_KEY`.
3. Get a webhook signing secret (for local dev, use the Stripe CLI):

   ```bash
   stripe login
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   # copy the printed whsec_… into STRIPE_WEBHOOK_SECRET
   ```

   (There's an npm shortcut: `npm run stripe:listen`.)

### 4. Run locally

```bash
npm run dev
# open http://localhost:3000
```

Keep `stripe listen` running in a second terminal so checkout webhooks reach your app.

**Try the realtime demo:** open a public board (`/b/your-slug`) in two browser windows and upvote in one — the count updates in the other instantly.

### 5. (Optional) Seed demo data

To populate a demo company, a public board, and sample posts/votes/comments for screenshots:

```bash
npm run seed
```

This uses your service-role key to create a few demo auth users and a Pro company. After it runs:

- **Public board:** `/b/acme-roadmap`
- **Log in as:** `demo@feedbackboard.dev` / `demo123456`

The script is **idempotent** — re-running wipes the previous demo company and recreates it. (For a portfolio demo you may want to delete these users afterward in **Supabase → Authentication → Users**.)

---

## 💳 Testing Stripe checkout

1. Sign up, create a board (free plan lets you make 1).
2. Try to create a second board → you're prompted to upgrade.
3. Go to **Dashboard → Billing → Upgrade to Pro** (or `/pricing`).
4. Use Stripe's test card: `4242 4242 4242 4242`, any future expiry, any CVC/ZIP.
5. On success, the webhook flips your company to **Pro** — you can now create unlimited boards.
6. **Manage subscription** opens the Stripe Billing Portal; cancelling there downgrades you back to Free (via the `customer.subscription.deleted` webhook).

---

## ▲ Deploy to Vercel

1. Push this repo to GitHub and **Import** it into [Vercel](https://vercel.com).
2. Add **all** environment variables from `.env.example` in **Project → Settings → Environment Variables**. Set `NEXT_PUBLIC_SITE_URL` to your production URL (e.g. `https://your-app.vercel.app`, no trailing slash).
3. Deploy.
4. In Stripe, create a **production webhook** at **Developers → Webhooks → Add endpoint**:
   - URL: `https://your-app.vercel.app/api/stripe/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.deleted`
   - Copy its signing secret into Vercel's `STRIPE_WEBHOOK_SECRET`.
5. Redeploy so the new env vars take effect.

> Supabase Realtime and Auth work the same in production — no extra config beyond the env vars.

---

## 🔒 Security notes (the interesting part)

- **RLS on every table.** Anonymous users can only `SELECT` rows on **public** boards. See `supabase/schema.sql` for the full policy set.
- **`vote_count` is never trusted from the client.** A `votes` insert/delete fires `handle_vote_change()`, which is the *only* thing that mutates `posts.vote_count`.
- **Only board owners may change `status`.** This is enforced two ways: the update RLS policy, **and** a `BEFORE UPDATE` trigger (`guard_post_status`) that rejects a status change by anyone who isn't the board owner — so even a direct DB call can't bypass it.
- **One vote per user per post** is a `UNIQUE (post_id, user_id)` constraint, not application logic.
- The **service-role key** is used in exactly one place (`app/api/stripe/webhook/route.ts`) and never reaches the browser.

---

## 📝 Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run seed` | Seed demo company/board/posts (needs service-role key) |
| `npm run stripe:listen` | Forward Stripe webhooks to localhost |

---

Built as a portfolio project to demonstrate full-stack Next.js + Supabase + Stripe with correct multi-tenant security.
