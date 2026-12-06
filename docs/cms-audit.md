# Alkhidmat Raazi Hospital — CMS Audit Report
**Phase A: Read-Only Repository & Live-Site Audit**
**Date:** 2026-10-24 | **Auditor:** Senior Engineering Agent | **Status:** Audit complete, no code changed

---

## 1. Exact Installed Versions

| Package | Installed |
|---|---|
| `next` | **15.3.9** |
| `react` / `react-dom` | **19.3.0** |
| `payload` | **3.90.2** |
| `@payloadcms/next` | **3.90.2** |
| `@payloadcms/db-postgres` | **3.90.2** |
| `@payloadcms/richtext-lexical` | **3.90.2** |
| `@payloadcms/storage-s3` | **3.90.2** |
| `next-intl` | **4.14.8** |
| Node engine | `>=22.0.0` |

All Payload packages are on the same 3.90.2 release. Next.js 15.3.9 is the currently deployed version. The project brief references a potential blank-admin issue for Next.js 16 (GitHub issue #17545); **this repo is on Next.js 15 — that specific issue does not apply here.** The Vercel import-map blank-screen risk from discussion #17910 is still relevant and addressed in §4.2.

---

## 2. Route & Architecture Map

Router: **App Router exclusively** (no Pages Router).

```
src/app/
├── (payload)/              ← Payload admin route group (isolated)
│   └── importMap.ts        ← CRITICAL: currently an empty stub {}
├── [locale]/               ← All public pages (next-intl, en default / ur prefixed)
│   ├── page.tsx            ← Homepage
│   ├── doctors/page.tsx    ← Doctor directory (reads static TS array)
│   ├── doctors/[slug]/     ← Doctor profile (reads static TS array)
│   ├── services/           ← Clinical services
│   ├── departments/        ← Department listing & detail
│   ├── portal/             ← Patient portal (external links only)
│   ├── e-services/         ← Home/e-services
│   ├── career/             ← Careers
│   ├── about/
│   ├── contact/
│   ├── locations/
│   ├── management/
│   ├── gallery/
│   ├── impact/
│   ├── donate/
│   ├── emergency/
│   ├── news/
│   ├── appointments/       ← Stub page (no booking engine)
│   ├── search/
│   ├── doctor-timings/
│   ├── patient-guide/
│   ├── legal/              ← Privacy, terms, complaints, etc.
│   └── licenses/
├── api/
│   ├── health/             ← Health check
│   └── search/             ← Internal search API
├── global-error.tsx
├── layout.tsx              ← Root layout (thin)
├── manifest.ts
├── robots.ts
└── sitemap.ts              ← Reads from static TS arrays (not from Payload)
```

**Localization:** `en` (default, no URL prefix) and `ur` (prefix `/ur`, RTL). Implemented with `next-intl` 4.14.8 + `localePrefix: 'as-needed'`. RTL set at `<html dir>` in locale layout. Payload localization configured for both locales with `fallback: true`.

---

## 3. Content Source Inventory (Current State — Everything is Static)

| File | Content | Size |
|---|---|---|
| `src/lib/data/doctors.ts` | 154 active consultants, full Doctor interface | 499 KB |
| `src/lib/data/departments.ts` | Clinical departments | 24 KB |
| `src/lib/data/services.ts` | Clinical & home services | 22 KB |
| `src/lib/data/locations.ts` | Facility locations | 11 KB |
| `src/lib/data/impact.ts` | Impact report metrics | 11 KB |
| `src/lib/data/management.ts` | Hospital management board | 13 KB |
| `src/lib/data/news.ts` | News articles | 7 KB |
| `src/lib/data/faqs.ts` | FAQs | 6 KB |
| `src/lib/data/gallery.ts` | Gallery images | 9 KB |
| `src/lib/data/accreditations.ts` | Licenses/accreditations | 9 KB |
| `src/lib/data/diagnostic-tests.ts` | Lab diagnostic tests | 95 KB |
| `src/lib/data/lab-instruments.ts` | Lab instruments | 17 KB |

**The entire public content system runs off hardcoded TypeScript arrays.** The Payload CMS is scaffolded and the schema is defined, but its database has never been connected to any public-facing page. Every page currently reads from static files — not from Payload.

**Hardcoded site constants in source code (not yet CMS-managed):**
- Emergency phone `051-111-122-333` — hardcoded in layout.tsx header
- WhatsApp `0300-5551943` — hardcoded in header
- Lab report URL `http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx` — hardcoded in header CTA
- Navigation items — hardcoded in layout.tsx (not read from Navigation global)

---

## 4. Critical Findings

### 4.1 🔴 BLOCKER — Middleware blocks `/admin` with 404

**File:** `src/middleware.ts` lines 99–109

```typescript
// Shield /admin: Deactivated in public portal per client requirements
if (pathname.startsWith('/admin')) {
  return new NextResponse('Not Found', { status: 404, ... })
}
```

The Payload admin UI at `/admin` is intentionally blocked at the middleware layer. No user can reach `/admin/login`. The `(payload)` route group exists in the app and `withPayload()` wraps the config, but the admin is unreachable on the live site.

**Required resolution:** Remove the 404 block (or change it to allow authenticated sessions) — confirm with client. Payload's own session-based auth should be the gate, not middleware. The middleware comment says "deactivated per client requirements" — this was a deliberate choice that must now be intentionally reversed with client sign-off before the admin can function.

**Alternative:** Deploy Payload admin on a separate subdomain (e.g., `cms.alkhidmatraazi.com`) and keep the 404 block on the main domain. Requires separate hosting/infrastructure.

### 4.2 🔴 BLOCKER — importMap is an empty stub

**File:** `src/app/(payload)/importMap.ts`

```typescript
export const importMap = {}
```

Payload admin requires a populated import map to resolve React Server Components for the admin panel. An empty import map produces a **blank/broken admin screen** — this is the class of failure described in GitHub discussion #17910.

**Required fix:** After unblocking middleware, run `npx payload generate:importmap`. Re-run whenever the schema changes. Also run `npx payload generate:types` to regenerate `payload-types.ts`.

### 4.3 🔴 BLOCKER — No database configured

`.env.local` has `DATABASE_URI=postgres://<DB_USER>:<DB_PASSWORD>@<DB_HOST>/<DB_NAME>?sslmode=require` (default placeholder, no actual DB running). No migrations have been committed. Payload cannot start without a valid database connection.

**Required:** Configure Neon (or a local Postgres) and run `npx payload migrate` before any admin work.

### 4.4 🔴 Must-resolve before commercial deployment — Vercel Hobby plan

**Evidence in `.env.local`:** VERCEL_OIDC_TOKEN JWT payload contains `"plan":"hobby"` and `"owner":"alpaca11"`.

Vercel Hobby terms prohibit commercial use. This is a client hospital website. Before any production launch, the project must move to a client-owned Vercel Pro/Team account or alternative hosting.

### 4.5 🟡 WARNING — Draft-leak in access control

`Pages`, `NewsArticles`, `LegalDocuments` have `versions: { drafts: true }` AND `access: { read: () => true }`. This means unauthenticated callers can fetch draft documents via Payload's REST API. Fix: scope `read` to only return published/active records for unauthenticated requests.

### 4.6 🟡 WARNING — Payload Local API bypasses access control by default

Payload's Local API sets `overrideAccess: true` by default. Any server component calling `payload.find()` for public rendering **must** explicitly pass `{ overrideAccess: false }` or drafts and unpublished records will be returned to public pages.

### 4.7 🟡 WARNING — SVG in Media collection mime types

`Content.ts` allows `image/svg+xml` in uploads. SVG without sanitization is an XSS vector. Should be removed from allowed types or guarded with a sanitization hook.

### 4.8 🟡 WARNING — CSP conflicts with Payload admin

The current CSP in `next.config.mjs` is strict and applies globally. Payload admin uses RSC and may conflict. Need to exempt `/admin` routes from the most restrictive CSP directives.

### 4.9 🟡 WARNING — PAYLOAD_SECRET is a weak dev default

`.env.local` line 8: `PAYLOAD_SECRET=raazi-dev-secret-change-in-production-1234567890`. Acceptable only in local dev. Production Vercel env must have a cryptographically random 64+ character secret.

---

## 5. Payload CMS Schema Assessment

### Collections Defined in payload.config.ts

| Collection | Slug | Drafts | Purpose | Status |
|---|---|---|---|---|
| AdminUsers | `admin-users` | No | CMS auth (4 roles) | ✅ Complete |
| Media | `media` | No | Images & PDFs | ⚠️ Remove SVG |
| Facilities | `facilities` | Yes | Hospital campuses | ✅ Complete |
| Buildings | `buildings` | No | Buildings per facility | ✅ |
| Floors | `floors` | No | Floors per building | ✅ |
| Rooms | `rooms` | No | Rooms per floor | ✅ |
| Departments | `departments` | Yes | Clinical departments | ✅ |
| Specialties | `specialties` | No | Specialty taxonomy | ✅ |
| Doctors | `doctors` | Yes | Consultant profiles | ✅ Complete |
| Services | `services` | TBD | Clinical services | ⚠️ Stub — needs full schema |
| ContactPoints | `contact-points` | TBD | Contact entries | ⚠️ Stub |
| Pages | `pages` | Yes | Editorial pages | ⚠️ Fix draft-leak |
| NewsArticles | `news-articles` | Yes | News | ⚠️ Fix draft-leak |
| FAQs | `faqs` | No | FAQs | ✅ |
| Notices | `notices` | No | Banner notices | ✅ |
| LegalDocuments | `legal-documents` | Yes | Privacy, terms | ⚠️ Fix draft-leak |
| DonationCampaigns | `donation-campaigns` | No | Donation links | ✅ |
| SearchAliases | `search-aliases` | No | Search optimization | ✅ |
| AuditEvents | `audit-events` | No | Audit log | ✅ |

### Globals Defined

| Global | Slug | Purpose | Status |
|---|---|---|---|
| SiteSettings | `site-settings` | Emergency phone, SEO, identity | ✅ Defined, not wired to frontend |
| Navigation | `navigation` | Main nav items | ✅ Defined, not wired to frontend |
| EmergencyBanner | `emergency-banner` | Emergency banner | ✅ Defined, not wired to frontend |

### Missing Collections / Globals (not yet defined)

- ❌ `ImpactReports` collection — impact metrics are in static `impact.ts` (11 KB)
- ❌ `Careers` / `Vacancies` collection — career page uses static data
- ❌ `Homepage` Global — for featured doctors, hero copy, impact section references

---

## 6. Render / Cache Model

All public pages use **static site generation** with `generateStaticParams` for locale routes. Doctor and department detail pages are pre-rendered at build time. **No ISR is currently in use.**

Content changes currently require a full new build and deploy. The CMS must solve this via `revalidatePath` / `revalidateTag` triggered from Payload afterChange/afterDelete hooks.

**Required revalidation map:**
- Doctor changes → `/doctors`, `/doctors/[slug]`, `/` (homepage featured section)
- Service changes → `/services`, `/services/[slug]`, `/`
- Department changes → `/departments`, `/departments/[slug]`
- SiteSettings changes → all routes (layout/header/footer)
- EmergencyBanner changes → all routes (layout)
- Homepage global changes → `/`

---

## 7. Deployment & Infrastructure

| Item | Current State | Risk |
|---|---|---|
| Hosting | Vercel Hobby (`alpaca11`) | 🔴 Commercial use prohibited |
| Database | Not configured | 🔴 Must configure |
| Media | Local `/public/media` committed to repo | 🟡 Not durable for CMS-managed uploads |
| R2 credentials | Empty in `.env.local` | 🟡 Must configure |
| Payload migrations | None committed | 🟡 First migration needed |
| `PAYLOAD_SECRET` | Weak dev default | 🔴 Must change in production |

### Neon Free Tier Caveats
- Compute scales to zero after inactivity (cold start ~1–3s)
- 0.5 GiB storage limit
- No downloadable backups on free plan
- Not a production SLA — upgrade before hospital goes live

### Cloudflare R2 Free Tier
- 10 GB storage, 1M write ops, 10M read ops per month
- Adequate for development phase
- No rate limit concerns at hospital content volumes

---

## 8. Environment Variables (Full Map)

| Variable | Purpose | Secret | Required Prod |
|---|---|---|---|
| `NEXT_PUBLIC_SERVER_URL` | CORS/CSRF origin | No | Yes |
| `PAYLOAD_SECRET` | JWT signing key (>=32 chars) | 🔴 Yes | Yes |
| `DATABASE_URI` | PostgreSQL connection string | 🔴 Yes | Yes |
| `S3_BUCKET` | R2 bucket name | No | Yes (durable uploads) |
| `S3_ACCESS_KEY` | R2 API key | 🔴 Yes | Yes |
| `S3_SECRET_KEY` | R2 API secret | 🔴 Yes | Yes |
| `S3_ENDPOINT` | R2 endpoint URL | No | Yes |
| `CLOUDFLARE_R2_PUBLIC_URL` | Public R2 delivery domain | No | Yes |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` | Transactional email | 🔴 Yes | Optional |
| `EMAIL_FROM` | Sender email | No | Optional |

---

## 9. Data Integrity Status

| Content | Source | Verification |
|---|---|---|
| 154 doctors | `data sheet 1.1` (client Excel) | Processed; some fields withheld pending confirmation |
| Doctor portraits | Client photographs | 154 processed, normalized |
| OPD schedules | Client Excel sheet | Many marked withheld/ambiguous |
| Specialties | Derived from doctor data | Consistent |
| Services | Partially client-provided | **CLIENT_DATA_CONFIRMATION_REQUIRED.md** exists |
| Impact metrics | Impact PDF document | Not independently verified |
| Facility addresses | `Data_information.docx` | Partially verified |
| Emergency numbers | Client documents | Verified against live site |

`CLIENT_DATA_CONFIRMATION_REQUIRED.md` (19 KB) in repo root documents all fields pending client sign-off. These fields must not be treated as confirmed.

---

## 10. Blocker Summary Table

| Blocker | Severity | Owner | Resolution |
|---|---|---|---|
| Middleware blocks `/admin` with 404 | 🔴 | Dev + Client | Remove block, confirm with client |
| `importMap.ts` is empty stub | 🔴 | Dev | `npx payload generate:importmap` |
| No `DATABASE_URI` configured | 🔴 | Project owner | Configure Neon or local Postgres |
| Vercel Hobby plan (commercial project) | 🔴 | Client | Move to client Vercel Pro account |
| Weak `PAYLOAD_SECRET` in production | 🔴 | Dev/Ops | Generate secure random secret |
| Draft-leak in Pages/NewsArticles access control | 🟡 | Dev | Fix `read` access function |
| SVG in Media mime types | 🟡 | Dev | Remove SVG from allowed types |
| Missing ImpactReports / Careers / Homepage globals | 🟡 | Dev | Create collections/globals |
| No revalidation hooks | 🟡 | Dev | Implement afterChange hooks |
| Frontend pages not connected to Payload | 🟡 | Dev | Data access layer + cutover |

---

## 11. What's Already Done (Do Not Redo)

- ✅ Payload 3.90.2 installed with all required packages
- ✅ `withPayload()` in `next.config.mjs`
- ✅ Payload config with 19 collections + 3 globals
- ✅ Doctors collection with full schema, verification metadata, OPD schedule structure
- ✅ Facilities, Buildings, Floors, Rooms hierarchy
- ✅ Role-based auth model (super_admin / content_admin / editor / viewer)
- ✅ Localization config (en/ur, fallback: true)
- ✅ S3 storage adapter (pending credentials)
- ✅ Logo component stub for admin panel
- ✅ 154 doctors in static data layer (verified source material for import)
- ✅ RTL/LTR localization working on public site
- ✅ Security headers in next.config.mjs and middleware
- ✅ All redirects, sitemap, robots.txt, SEO metadata

## 12. Implementation Order (After Blockers Resolved)

1. Configure database (Neon or local Postgres)
2. Fix middleware — unblock `/admin` (with client sign-off)
3. Fix CSP for `/admin` routes
4. Run `npx payload generate:importmap` and `npx payload generate:types`
5. Run `npx payload migrate` — create initial schema
6. Verify `/admin/login` renders a real form in a fresh browser
7. Fix draft-leak access control (Pages, NewsArticles, LegalDocuments)
8. Remove SVG from Media mime types
9. Create missing collections (ImpactReports, Careers, Homepage Global)
10. Build server-only data access layer using Payload Local API with `overrideAccess: false`
11. Build revalidation hooks on all collections/globals
12. Build idempotent import script (dry-run first) from static arrays to Payload DB
13. Verify import (all 154 doctors, departments, specialties)
14. Wire public pages to Payload Local API (replace static array reads)
15. Update sitemap.ts to read from Payload
16. Test: full publish flow (draft → publish → public page shows content)
17. Test: auth (editor cannot access admin endpoints directly)
18. Test: media durability after redeploy
19. Handover documentation

---

*No code was modified during this audit. All findings are from code inspection and live site review only.*
