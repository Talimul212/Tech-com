# Tech.com

**Live demo: [techcom-shop.vercel.app](https://techcom-shop.vercel.app)**

[![Tech.com home page](docs/screenshots/home.jpg)](https://techcom-shop.vercel.app)

A marketplace for used laptops, phones, tablets, watches and audio gear in Bangladesh. Every listing carries a condition grade (A, B or C), and each device can only be sold once.

Version 2 is a full rewrite of the original React + Express + MongoDB project as one Next.js application. It is a portfolio project: the devices, sellers and sales on the live site are demo data, and payments run in the gateways' test mode.

**Stack:** Next.js 16, React 19, TypeScript, PostgreSQL (Supabase), Prisma 7, Better Auth, Tailwind CSS 4, hosted on Vercel

## Screenshots

| Shop | Product |
| --- | --- |
| ![Shop page with filters and device photos](docs/screenshots/shop.jpg) | ![Product page with price, condition grade and specifications](docs/screenshots/product.jpg) |
| **Checkout** | **Admin dashboard, dark theme** |
| ![Checkout page with delivery form and payment methods](docs/screenshots/checkout.jpg) | ![Admin dashboard with sales chart and category totals](docs/screenshots/dashboard.jpg) |

## Features

- Search and filter by category, brand, tag, grade and price
- Checkout with cash on delivery or four Bangladeshi gateways: bKash, SSLCommerz, shurjoPay and UddoktaPay
- Failed payments can be retried with another gateway; unpaid devices go back on sale after 30 minutes
- **Buyer:** order tracking, saved devices, seller reviews, reporting a listing
- **Seller:** listings with photo upload, home-page advertising, order fulfilment, sales by month
- **Admin:** user roles, suspension, reported listings, a step-by-step log of every gateway message
- Light and dark themes
- SEO: a title, description and link preview for each page, sitemap, robots.txt and structured data for products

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

bKash, SSLCommerz and shurjoPay have been tested through to a completed sandbox payment. For UddoktaPay, the final payment step has not been tested yet.

## Use Supabase

1. Create a project at [supabase.com](https://supabase.com) and save its database password.
2. Press **Connect** at the top of the project and find the pooler connection strings.
3. In `.env`, remove `DATABASE_POOL_MAX`, then set `DATABASE_URL` (transaction pooler, port 6543) and `DIRECT_URL` (session pooler, port 5432). Keep the ending shown in `.env.example`. If the password has symbols such as `%`, `&` or `?`, percent-encode them.
4. Run `npm run db:migrate`, then `npm run db:seed`.

For photo uploads, create a public Storage bucket named `products` and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

## Deploy to Vercel

Import the repository in Vercel and set these environment variables: `DATABASE_URL` (transaction pooler), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (the site's address) and `PAYMENTS_MODE`. Run the migrations from your own machine first. `vercel.json` sets the region to London; change it to the one closest to your database.
