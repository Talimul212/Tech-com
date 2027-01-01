# Tech.com

A marketplace for used laptops, phones, tablets, watches and audio gear in Bangladesh. Every listing carries a condition grade (A, B or C), and each device can only be sold once.

Version 2 is a full rewrite of the original React + Express + MongoDB project as one Next.js application.

**Stack:** Next.js 16, React 19, TypeScript, PostgreSQL (Supabase), Prisma 7, Better Auth, Tailwind CSS 4

## Features

- Search and filter by category, brand, tag, grade and price
- Checkout with cash on delivery or four Bangladeshi gateways: bKash, SSLCommerz, shurjoPay and UddoktaPay
- Failed payments can be retried with another gateway; unpaid devices go back on sale after 30 minutes
- **Buyer:** order tracking, saved devices, seller reviews, reporting a listing
- **Seller:** listings with photo upload, home-page advertising, order fulfilment, sales by month
- **Admin:** user roles, suspension, reported listings, a step-by-step log of every gateway message
- Light and dark themes, sitemap and product structured data

## Security

- Roles are checked on the server for every page and action, and cannot be set by the client
- Prices come from the database; an online order becomes paid only after the server checks the amount with the gateway itself
- Ordering is atomic, so two buyers cannot get the same device
- Login, orders, listings, reports and the contact form are rate limited
- Uploads are checked by file content, not by name
- Row Level Security closes Supabase's public Data API

## Run it locally

Needs Node.js 22 or newer.

```bash
npm install
cp .env.example .env    # then fill in BETTER_AUTH_SECRET
npm run db:local        # keep this running; no Postgres installation needed
# If that window was closed by force and the data no longer opens: npm run db:local -- --restore
```

In a second terminal:

```bash
npm run db:migrate
npm run db:seed         # demo devices and accounts
npm run db:import-legacy  # optional: listings from version 1
npm run dev             # http://localhost:3000
```

Demo accounts are `admin@example.com`, `seller@example.com` and `buyer@example.com`. Their password is `SEED_PASSWORD` from `.env`.

## Payments

`PAYMENTS_MODE="sandbox"` uses the gateways' public test accounts, so no keys are needed and no money moves. Each gateway is one adapter in `src/lib/payments` with a `create` and a `verify` function. The [payment guide in Bangla](docs/payments.bn.md) covers the flow, test numbers and going live.

## Use Supabase

1. Create a project at [supabase.com](https://supabase.com) and save its database password.
2. Press **Connect** at the top of the project and find the pooler connection strings.
3. In `.env`, remove `DATABASE_POOL_MAX`, then set `DATABASE_URL` (transaction pooler, port 6543) and `DIRECT_URL` (session pooler, port 5432). Keep the ending shown in `.env.example`.
4. Run `npm run db:migrate`, then `npm run db:seed`.

For photo uploads, create a public Storage bucket named `products` and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
