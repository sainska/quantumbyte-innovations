# QuantumByte Innovations

A server-rendered Next.js site and client workspace for fixed-scope software and automation projects. The application includes public service pages, lead capture and estimates, a staff lead pipeline, client projects, milestones, files, change requests, invoices, and Paystack checkout.

## Requirements

- Node.js 20.9 or newer
- A Supabase project
- A Resend account and verified sending domain for email
- A Paystack merchant account for checkout

## Local setup

1. Install dependencies and create local configuration:

   ```sh
   npm ci
   cp .env.example .env.local
   ```

2. Fill in the Supabase project URL, anon key, and service-role key. Keep `SUPABASE_SERVICE_ROLE_KEY` and all payment/email secrets server-side; never prefix them with `NEXT_PUBLIC_`.

3. Apply [`supabase/migrations/202612270001_initial.sql`](./supabase/migrations/202612270001_initial.sql) in the Supabase SQL editor or using the Supabase CLI.

4. In Supabase Auth, configure the site URL and add `http://localhost:8080/auth/callback` to the redirect URL allowlist. Create/invite client and staff users from the Supabase dashboard; public sign-up is intentionally disabled. The migration creates a client profile for each new Auth user.

5. Promote the initial administrator from the Supabase SQL editor after that user has signed in once:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'admin@example.com';
   ```

6. Configure Resend. Set `RESEND_API_KEY`, `EMAIL_FROM` (a verified sender), and `FOUNDER_EMAIL`. Set `BOOKING_URL` and `GUIDE_URL` for the two lower lead-score follow-ups.

7. Add a Paystack secret key. Use a test key locally, then configure the live key only in the production secret manager. Set the webhook URL to `https://your-domain.example/api/payments/webhook`. Enable the payment methods, including mobile money/STK where applicable, in the Paystack merchant dashboard; the available methods depend on the merchant account and currency.

8. Start the app:

   ```sh
   npm run dev
   ```

## Currency and pricing

The estimator's base prices are denominated in `PAYSTACK_DEFAULT_CURRENCY` (KES by default). Regional detection uses Vercel's country header, then the browser language region. It selects a detected currency only when that currency is explicitly enabled.

Set `PAYSTACK_CURRENCIES` to the currencies that the Paystack account supports. For each enabled non-default currency, configure `PAYSTACK_CURRENCY_RATES` as comma-separated `CODE:rate` pairs, where each rate is the number of units of that currency per one unit of the default currency (for example, `USD:<approved-rate>,GBP:<approved-rate>`). Replace the placeholders with current, approved rates before enabling those currencies. Rates are fixed configuration, not live FX conversion. Update them deliberately; saved quotes and invoices retain their original amounts and currency.

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## Production setup

1. Link the GitHub repository to Vercel and configure the required environment variables for the Production environment. `NEXT_PUBLIC_SITE_URL` must be the canonical HTTPS origin.
2. Apply the Supabase migration, configure the Auth redirect allowlist for the production domain, and promote the first administrator as above.
3. Configure verified Resend sender details, production Paystack live credentials, the Paystack webhook URL, and merchant payment methods. Do not put live keys in source control or chat.
4. Deploy through the linked Vercel project. Verify magic-link login, lead and contact submissions, quote approval mail, client portal access, private file access, and Paystack test/live transactions before opening the site to customers.

## Operational notes

- Clients can access only projects assigned to their Auth profile; row-level policies enforce project access in the database.
- Private project uploads are limited to 4 MB and PDF, JPEG, PNG, WebP, or plain text.
- Quote links use private, unguessable tokens. Share them only with the intended client.
- Paystack webhooks are signature-checked and the transaction is independently verified before database settlement.
- Live Supabase, Resend, Paystack, and Vercel configuration is account-specific and must be completed before production operation.
