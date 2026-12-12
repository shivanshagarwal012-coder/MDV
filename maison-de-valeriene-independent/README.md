# Maison De Valeriene — Independent Storefront

A standalone Next.js e-commerce project for `maisondevaleriene.com`. This is independent of Shopify. It uses the Dark Atelier visual direction, the supplied campaign and hoodie images, Supabase for the catalogue/orders, and Razorpay for INR payments.

## Current build status

- Responsive editorial homepage, collection listing and product detail routes: included.
- Shopping bag and checkout form: included.
- Supabase schema, unpublished product seed rows, order storage and inventory-aware payment confirmation function: included.
- Razorpay server-side order creation, checkout-signature verification and webhook endpoint: included.
- Actual prices, sizes, inventory, shipping policy and returns policy: **not supplied yet**. Seed products are intentionally unpublished and have no purchasable variants. Add real commercial details before enabling products.
- No provider API keys are embedded. Do not place secret keys in frontend code or commit them to Git.

## Stack

- Next.js App Router + React + TypeScript
- Supabase Postgres (catalogue, variants, orders)
- Razorpay Standard Checkout (INR)
- Vercel hosting (recommended for the provided deployment path; use a commercial plan for a commercial storefront)
- GoDaddy DNS for the custom domain

## 1. Run locally

1. Install Node.js 22 or later.
2. Copy `.env.example` to `.env.local`.
3. Run `npm install`.
4. Run `npm run dev` and open `http://localhost:3000`.

The visual preview works without Supabase or Razorpay keys. Checkout will intentionally report as not configured until backend credentials, products, variant pricing and shipping are ready.

## 2. Create the Supabase database

1. Create a Supabase project in an account owned by the business.
2. Open SQL Editor and run `supabase/schema.sql`.
3. In Project Settings → API, copy the Project URL, anon/public key and service-role key into local environment variables and later the hosting provider's environment variables.
4. Keep the service-role key server-only. Never prefix it with `NEXT_PUBLIC_`.
5. In the `products` table, set `is_published=true` only after adding approved product variant rows with real sizes, positive prices in paise, and correct inventory quantities.

The seed rows start unpublished. For every product, add one `product_variants` row per sellable size. Example: if a size costs ₹2,499, set `price_paise=249900`. Add the SKU and actual inventory quantity. Do not activate a size with zero stock.

## 3. Configure Razorpay

1. Complete Razorpay's merchant onboarding and use TEST keys first.
2. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in the hosting environment settings.
3. Set a confirmed flat delivery charge in `SHIPPING_FLAT_RATE_PAISE` (for example, ₹99 = `9900`; use `0` only if free shipping is an intentional policy).
4. In Razorpay Dashboard → Webhooks, add `https://maisondevaleriene.com/api/razorpay/webhook` and configure a webhook secret as `RAZORPAY_WEBHOOK_SECRET`.
5. Enable the `payment.captured` and `payment.failed` events.
6. Test successful, failed and duplicate payment callbacks before switching to live keys.

The backend calculates every line total from Supabase variant prices. It does not trust amounts sent by the browser. Payment signature verification and captured-payment status checks happen on the server.

## 4. Deploy to Vercel

1. Create/connect a GitHub repository and push this project to it. Vercel Hobby is for personal, non-commercial use; a live shop needs an eligible commercial plan such as Pro. Check current Vercel pricing before activating a subscription. Netlify is an alternative host if its current commercial-use and monthly-credit terms suit the shop.
2. Import the repository in Vercel.
3. Add all environment variables from `.env.example` in Vercel Project → Settings → Environment Variables.
4. Deploy a preview first. Test mobile and desktop layouts, product variants, bag, checkout, payment success, payment failure and webhook delivery.
5. Connect the custom domain only after the preview works.

## 5. Connect the GoDaddy domain

In Vercel Project → Settings → Domains, add both `maisondevaleriene.com` and `www.maisondevaleriene.com`. Vercel will show the exact DNS records for this project.

In GoDaddy → Domain Portfolio → `maisondevaleriene.com` → DNS, add or edit the A record for host `@` and the CNAME record for host `www` using the exact targets Vercel provides. Do not delete MX/TXT records used by email. If an existing A or CNAME record points at Shopify, only replace the web records after the new site has passed testing and you're ready to move traffic. Keep email-related records unchanged. Vercel issues the SSL certificate after DNS validation.

## 6. Launch checklist

- [ ] Confirm product titles and final descriptions.
- [ ] Confirm all prices, size chart, available sizes, SKU and stock by variant.
- [ ] Confirm whether shipping is flat, free above a threshold, or calculated by zone.
- [ ] Add approved shipping, cancellation, return/exchange and privacy/terms policies.
- [ ] Add legal seller name and support/contact details required by the payment provider and applicable law.
- [ ] Complete payment provider onboarding under the legally eligible account holder/business.
- [ ] Test Razorpay in TEST mode, including webhooks and refund workflow.
- [ ] Connect domain and verify HTTPS, redirect and canonical URL.
- [ ] Keep Shopify available until DNS has propagated and the new site has been checked.

## Important security notes

- Use TEST payment keys before live payments.
- Never expose `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, or `SUPABASE_SERVICE_ROLE_KEY` to the browser.
- Orders are created on the server, and payment totals are taken from database prices, not cart values.
- Inventory is reduced only when a captured payment has been verified. If inventory is insufficient at finalization, the order is marked `needs_attention` for manual resolution.
- Before launch, add rate limiting, monitoring, backups and a documented refund/support process.
- The initial payment flow is an integration scaffold, not a production certification. Run end-to-end test-mode orders, verify webhook retries, test out-of-stock and duplicate callbacks, and have the payment provider/business owner approve the live setup before taking customer payments.

## 7. Manage products and orders

After Supabase is connected and `supabase/schema.sql` has been run:

1. In Supabase → Authentication → Users, create the owner/admin login with a strong password.
2. Copy that user's ID and run `insert into public.profiles (id, is_admin) values ('YOUR-AUTH-USER-UUID', true) on conflict (id) do update set is_admin = true;` in SQL Editor.
3. Sign in at `/admin` on the deployed site. Add the real available sizes, prices in rupees and stock quantities for each hoodie. Publish the product only when the details are correct.
4. The admin console shows the latest orders. Never share the admin login or service-role key.
