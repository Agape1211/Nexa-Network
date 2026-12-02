# Nexa Network

Nexa Network is a multi-tenant workspace for small ISP and WiFi hotspot operators. It uses Next.js App Router, Supabase Auth, and Postgres. Manual payment records are supported; there is no payment gateway integration.

## Available workflows

- Create a workspace and hotspot packages priced in whole Tanzanian shillings.
- Read the public beginner guide at `/academy` for hotspot basics, package planning, voucher handling, payment records, and a plain-language glossary.
- Generate batches of up to 250 cryptographically random voucher codes.
- Print, copy, share, or download the new codes as CSV. The plaintext codes appear only in the generation response; store or print them before leaving the page.
- Review recent voucher inventory. The database stores SHA-256 digests, and authenticated clients cannot read the digest column.
- Record cash, mobile money, bank deposit, or other manual payments. The package price is read from the database. An owner, administrator, or accountant can confirm a pending payment.
- Review recent sales and payment status, tenant activity, customer totals, and router status.

Voucher issuing is available to owners, administrators, and voucher agents. Package setup is limited to owners and administrators. Voucher sales can be recorded by owners, administrators, accountants, and voucher agents. Router provisioning, captive portal integration, customer management screens, and automated payment collection remain future work. Router access must run through a separately hosted authenticated network agent or private VPN; do not connect serverless functions to arbitrary private router addresses.

## Requirements

- Node.js 22 or newer
- npm
- A Supabase project with email authentication enabled, or Docker for the local Supabase stack

## Local setup

```bash
npm install
cp .env.example .env.local
chmod 600 .env.local
```

For a local Supabase stack, run:

```bash
npx supabase start
npx supabase status
```

Use the local API URL and publishable key shown by `supabase status` in `.env.local`. The local stack applies the migrations in order. To run the database security tests, use `npx supabase test db`.

For a hosted Supabase project, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`, then apply the migrations in `supabase/migrations/` using the Supabase CLI or SQL editor. Never put a `service_role` or secret key in a `NEXT_PUBLIC_` variable. The voucher workflows require both `20261202000000_initial_platform.sql` and `20261202124407_voucher_sales_workflows.sql`.

Start the web app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, confirm the email if enabled, sign in, and create a workspace.

## Database and security

Tenant-owned records carry `tenant_id` and use row-level security. The voucher sale operation runs in one database transaction: it looks up a code digest, checks tenant role and package status, locks the voucher, writes its linked manual transaction, and marks it sold. The private routine verifies the caller because it needs to read the digest without granting that column to clients. Voucher codes are never written to audit metadata.

`.env.local` is ignored by Git and should remain readable only by its owner. The Next.js config refuses Supabase `sb_secret_` keys and legacy `service_role` JWTs in `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and blocks public environment variable names that indicate secrets, service-role keys, access tokens, or private keys. Only the publishable key belongs in that browser-visible variable.

Manual sale methods do not initiate charges. Pending payments can be confirmed by an owner, administrator, or accountant. The database enforces one transaction per voucher.

Router and PPPoE credentials belong in a separately managed encrypted vault. The database stores only a `credential_ref`.

## Commands

```bash
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npx supabase test db
```

## Deploy to Vercel

Import the repository into Vercel, set the two Supabase environment variables for Preview and Production, and configure the allowed authentication redirect URLs in Supabase Auth. Apply both migrations before deploying. Never expose database secret keys in browser variables.

## Troubleshooting

- **The dashboard asks to connect a workspace:** verify `.env.local` has the project URL and publishable key, and restart `npm run dev` after changing it.
- **Voucher or sale data cannot load:** confirm both migrations applied and the signed-in user belongs to the tenant with an allowed role.
- **A voucher code cannot be retrieved:** codes are displayed only once for security. Save, print, share, or download them immediately after generating the batch.
- **A payment cannot be confirmed:** only a pending voucher transaction can be confirmed, and the current role must be owner, administrator, or accountant.

The previous Express source and public pages have been removed. The SQLite files in `data/` remain untouched for possible future data migration.

