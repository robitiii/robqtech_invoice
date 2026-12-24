# Cloudflare Workers Migration & Parity Runbook

This runbook documents the **\$0 Cloudflare Workers Free** live staging deployment built in Phase 5 on branch `perf-redesign-cloudflare`. Production Vercel (`https://invoice.robqtech.co.za` on `main`) remains untouched until you verify Clerk login & PayFast sandbox ITN and decide to cut over.

---

## 1. Live Measured Parity Benchmark (24 Dec 2026 — South Africa, `JNB` Edge)

- **Live Cloudflare Workers Free URL:** `https://robqtech-billing.robitiierady.workers.dev`
- **Cloudflare Version ID:** `061daab9-f00b-4f0c-8d44-a1dc09dce22a`
- **Adapter Pairing:** `next@16.5.2` + `@opennextjs/cloudflare@1.21.2` + `wrangler@4.177.0`
- **Cron Trigger:** `0 7 * * *` -> `/api/cron/reminders` (deployed & live)

| Metric / Flow | Vercel Production (`invoice.robqtech.co.za`) | Cloudflare Workers Free (`robqtech-billing`) | Result |
|---|---:|---:|---|
| Landing `/` TTFB (3 runs) | `2677, 730, 1245 ms` (avg **`1551 ms`**) | `767, 211, 180 ms` (avg **`386 ms`**) | **4.0x faster** |
| `/app` TTFB (3 runs) | `744, 229, 233 ms` (avg **`402 ms`**) | `182, 96, 85 ms` (avg **`121 ms`**) | **3.3x faster** |
| `/dashboard` TTFB (3 runs) | `541, 523, 496 ms` (avg **`520 ms`**) | `82, 51, 83 ms` (avg **`72 ms`**) | **7.2x faster** |
| `GET /api/templates` | `401` | `401 {"error":"Unauthorized"}` | PASS |
| `GET /api/presets` | `401` | `401 {"error":"Unauthorized"}` | PASS |
| `GET /api/admin/overview` | `401` | `401 {"error":"Unauthorized"}` | PASS |
| `GET /api/cron/reminders` | `401` | `401 {"error":"Unauthorized"}` | PASS |
| `GET /api/pdfs/test-missing` (Neon DB) | N/A | `404 {"error":"Document not found"}` | PASS |
| `GET /p/nonexistent-token-check` | N/A | `200` (no Clerk redirect) | PASS |
| `POST /api/webhooks/payfast` | `400` | `400 {"error":"Invalid signature"}` | PASS |
| `Total Upload` (uncompressed) | N/A | `14757.85 KiB` (**`~14.41 MiB`** / `64 MiB` limit) | **4.4x headroom** |
| `Total Upload` (gzipped) | N/A | `3550.47 KiB` (`~3.47 MiB`) | PASS |
| Static assets | Vercel CDN | `69` files via `env.ASSETS` | PASS |
| Runtime errors / `1102` CPU cap | N/A | **0 errors** across all 16 live checks | **Free viable for staging** |
| Monthly base cost | `\$0` Hobby (non-commercial) / `\$20/mo` Pro | `\$0` Free (commercial OK) / `\$5/mo` Paid | **\$0 - \$5/mo** |

### Important Note Fixed During Live Testing
- Initial deploy on `@opennextjs/cloudflare@1.20.4` + `next@16.5.1` threw Cloudflare error `1101` (`ReferenceError: e is not defined` in `load-manifest.external.js`). Upgrading to **`next@16.5.2` + `eslint-config-next@16.5.2` + `@opennextjs/cloudflare@1.21.2`** completely resolved it and shrank the bundle by `1.1 MiB`.
- Next.js 16 Node.js middleware (`proxy.ts`) is still labeled experimental by OpenNext — test interactive Clerk sign-in / sign-out thoroughly on staging before cutting over production DNS.
- Windows builds work cleanly today, and `.github/workflows/cloudflare-staging.yml` provides Linux (`ubuntu-latest`) CI parity for future deploys.

---

## 2. Secrets Already Synced (11 Keys)

`DATABASE_URL`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `PAYFAST_MERCHANT_ID`, `PAYFAST_MERCHANT_KEY`, `PAYFAST_PASSPHRASE`, `PAYFAST_SANDBOX`, `PAYFAST_CHECKOUT_MODE`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CRON_SECRET`.

*(To update a single secret later: `npx wrangler secret put <KEY>`.)*

---

## 3. Cost-Protection Guardrails Built In

1. **Logo Deduplication (`lib/logo-store.ts`):** Strips inline base64 `logoDataUrl` strings out of `invoices.payload_json` on write, stores the logo once in `business_profiles`, and hydrates it dynamically on read via `LEFT JOIN business_profiles` (cuts Neon storage 10x–30x).
2. **Monthly Email Fair-Use Cap (`lib/email-quota.ts` + `email_usage_monthly`):** Atomic `300 emails/month` per Pro account across `/api/invoices/send`, `/api/invoices/[id]/remind`, and `/api/cron/reminders`, with automatic quota refund if Resend fails.

---

## 4. Optional Later: Enable R2 PDF Caching & Server-Side PDFs

When revenue covers Workers Paid (`\$5/mo`) or you add a card on file for R2's free tier (`10 GB`, `\$0` egress):
```powershell
npx wrangler r2 bucket create robqtech-billing-pdfs
```
Then uncomment `r2_buckets` (`PDF_BUCKET`) and `browser` (`BROWSER`) inside `wrangler.jsonc`, run `npm run cf:typegen`, and redeploy (`npm run cf:build` && `npm run cf:deploy`).

---

## 5. Production DNS Cutover & Instant Rollback Checklist

### Cutover (Only After Interactive Login & PayFast Check)
1. Upgrade to **Workers Paid (`\$5/mo`)** once 2+ Pro subscribers cover the cost (removes the `10 ms` Free CPU ceiling permanently so heavy authenticated SSR pages never risk `1102` under traffic spikes).
2. Attach custom domain `invoice.robqtech.co.za` to `robqtech-billing` in Cloudflare Dashboard -> Workers & Pages -> Settings -> Domains & Routes.
3. Keep **Clerk** authenticated routes strictly on `invoice.robqtech.co.za` (zero satellite domains required for `/p/[token]`).
4. Confirm **PayFast** live Notify URL remains `https://invoice.robqtech.co.za/api/webhooks/payfast`.
5. Remove the Vercel cron from `vercel.json` only after confirming Cloudflare's `0 7 * * *` Cron Trigger in Workers Logs (prevents duplicate daily reminder emails).

### Instant Rollback to Vercel
1. Remove the `invoice.robqtech.co.za` custom domain route from `robqtech-billing` and point DNS back to Vercel (`cname.vercel-dns.com`).
2. Both hosts share the same Neon PostgreSQL database — zero data loss, zero migration rollback needed.
