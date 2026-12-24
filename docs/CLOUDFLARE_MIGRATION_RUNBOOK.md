# Cloudflare Workers Migration & Parity Runbook

This runbook documents the **\$0 Cloudflare Workers Free** staging setup built in Phase 5 on branch `perf-redesign-cloudflare`. Production Vercel (`https://invoice.robqtech.co.za` on `main`) remains untouched until you verify live parity and decide to cut over.

---

## 1. Current Verified Build & Bundle Metrics

| Metric / Flow | Vercel Production (`invoice.robqtech.co.za`) | Cloudflare Workers Free (`robqtech-billing`) |
|---|---|---|
| Landing `/` TTFB (3 runs) | `2677, 730, 1245 ms` (avg `1551 ms`) | Pending live `*.workers.dev` deploy |
| `/app` TTFB (3 runs) | `744, 229, 233 ms` (avg `402 ms`) | Pending live `*.workers.dev` deploy |
| `/dashboard` TTFB (3 runs) | `541, 523, 496 ms` (avg `520 ms`) | Pending live `*.workers.dev` deploy |
| Standard `next build` | PASS (`34` routes compiled) | PASS (`34` routes compiled) |
| `opennextjs-cloudflare build` | N/A | PASS (`@opennextjs/cloudflare@1.20.4`) |
| `Total Upload` (uncompressed) | N/A | `15857.75 KiB` (`~15.49 MiB` / `64 MiB` limit) |
| `Total Upload` (gzipped) | N/A | `3757.47 KiB` (`~3.67 MiB`) |
| Static assets | Vercel CDN | `69` files via `env.ASSETS` |
| Monthly base cost | `\$0` Hobby (non-commercial) / `\$20/mo` Pro | `\$0` Workers Free (commercial allowed) / `\$5/mo` Paid |
| PDF generation | Client-side A4 capture | Client-side A4 fallback (`R2` + `BROWSER` ready) |
| Daily Cron (`0 7 * * *`) | `vercel.json` -> `/api/cron/reminders` | `worker/index.ts` `scheduled()` -> `/api/cron/reminders` |
| Clerk Auth | Verified live on `invoice.robqtech.co.za` | Pending live `*.workers.dev` test |
| PayFast ITN Webhook | Verified live | Pending live sandbox test |
| CPU limit per request | Serverless duration | `10 ms` Free (check for error `1102` on SSR) |

### Build Warnings to Know
- **Windows warning:** OpenNext warns that Windows builds can hit POSIX/path edge cases; use `.github/workflows/cloudflare-staging.yml` (Linux `ubuntu-latest`) for reproducible staging/production deploys.
- **`proxy.ts` Node middleware warning:** `@opennextjs/cloudflare@1.20.4` marks Next.js 16 Node.js middleware (`proxy.ts`) as experimental — thoroughly test Clerk sign-in/sign-out and `/dashboard` redirects on `*.workers.dev` before cutting over production DNS.

---

## 2. Deploy Live to Cloudflare Workers Free (`\$0`, No Card Required)

1. Authenticate Wrangler in an interactive terminal:
   ```powershell
   npx wrangler login
   ```
2. Build and deploy to `https://robqtech-billing.<your-subdomain>.workers.dev`:
   ```powershell
   npm run cf:build
   npm run cf:deploy
   ```
3. Sync required Worker secrets (never commit values to git):
   ```powershell
   npx wrangler secret put DATABASE_URL
   npx wrangler secret put CLERK_SECRET_KEY
   npx wrangler secret put NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
   npx wrangler secret put PAYFAST_MERCHANT_ID
   npx wrangler secret put PAYFAST_MERCHANT_KEY
   npx wrangler secret put PAYFAST_PASSPHRASE
   npx wrangler secret put PAYFAST_SANDBOX
   npx wrangler secret put PAYFAST_CHECKOUT_MODE
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put RESEND_FROM_EMAIL
   npx wrangler secret put CRON_SECRET
   ```
   *(Optional: `npx wrangler secret put ADMIN_EMAILS` if configured separately.)*

4. Test every flow against `https://robqtech-billing.<your-subdomain>.workers.dev`:
   - `GET /`, `GET /app`, `GET /dashboard` (watch Cloudflare Logs/Traces for `1102` CPU-limit errors under the `10 ms` Free ceiling).
   - `GET /p/<token>` (must load cleanly without Clerk redirects).
   - `GET /api/pdfs/<id>` (returns `501` JSON fallback cleanly while R2/Browser are disabled).
   - Clerk sign-in / sign-out (add your `*.workers.dev` URL in Clerk Dashboard allowed origins if testing login on staging).
   - PayFast Sandbox ITN pointing temporarily to staging URL.

---

## 3. Optional Later: Enable R2 PDF Caching & Server-Side PDFs

When revenue covers Workers Paid (`\$5/mo`) or you add a card on file for R2's free tier (`10 GB` storage, `\$0` egress):
1. Create the R2 bucket:
   ```powershell
   npx wrangler r2 bucket create robqtech-billing-pdfs
   ```
2. Uncomment `r2_buckets` (`PDF_BUCKET`) and `browser` (`BROWSER`) inside `wrangler.jsonc`.
3. Run `npm run cf:typegen` to regenerate `worker-configuration.d.ts`.
4. Redeploy with `npm run cf:build` and `npm run cf:deploy`.

---

## 4. Production DNS Cutover & Instant Rollback Checklist

### Cutover (Only After Live Staging Parity Passes)
1. Confirm **Cloudflare Workers** staging passes all checks above (no `1102` CPU errors; upgrade to Workers Paid `\$5/mo` only if SSR hits the `10 ms` Free cap).
2. Confirm all production secrets (`PAYFAST_SANDBOX="false"`, live Clerk keys, live `DATABASE_URL`, `RESEND_API_KEY`, `CRON_SECRET`) are synced via `wrangler secret put`.
3. Attach custom domain `invoice.robqtech.co.za` to the `robqtech-billing` Worker in Cloudflare Dashboard -> Workers & Pages -> Settings -> Domains & Routes.
4. Keep **Clerk** authenticated routes strictly on `invoice.robqtech.co.za` (zero satellite domains required for `/p/[token]` white-label portals).
5. Confirm **PayFast** live Notify URL remains `https://invoice.robqtech.co.za/api/webhooks/payfast`.
6. Verify live routes: `/`, `/app`, `/dashboard`, `/api/templates` (`401`), `/api/presets` (`401`), `/api/admin/overview` (`401`), `POST /api/webhooks/payfast` (`400`), `/api/cron/reminders` (`401`).
7. Disable the Vercel cron in `vercel.json` only after Cloudflare's `0 7 * * *` Cron Trigger is confirmed running cleanly in Workers Logs (to avoid duplicate reminder emails).

### Instant Rollback to Vercel
1. In Cloudflare Dashboard, remove the `invoice.robqtech.co.za` custom domain route from the `robqtech-billing` Worker and re-enable the DNS record pointing back to Vercel (`cname.vercel-dns.com`, DNS-only / grey cloud if needed).
2. Vercel production (`main`) stays warm and untouched — traffic returns to Vercel immediately with zero database migration or data loss (both hosts share the same Neon PostgreSQL database).
