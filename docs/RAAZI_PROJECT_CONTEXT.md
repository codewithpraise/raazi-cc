# RAAZI HOSPITAL RAWALPINDI — CANONICAL PROJECT MAP & CONTEXT

> **PROJECT**: Alkhidmat Raazi Hospital Rawalpindi Digital Experience
> **LOCATION**: 24-B-1, Chandni Chowk, Satellite Town, Murree Road, Rawalpindi
> **HOTLINE**: 051-111-122-333 · **RECEPTION**: 051-484-9400

---

## 1. Technology & Design System
- **Framework**: Next.js 15 (App Router, RSC, i18n via next-intl, Turbopack/Webpack)
- **Styling**: Tailwind CSS + Pure CSS Variables (`globals.css`)
- **Theme Palette**:
  - Clinical Deep Navy: `#052E5C`
  - Clinical Royal Blue: `#0B4F9E`
  - Emergency Crimson: `#C8102E`
  - Dark Surface Obsidian: `#121215`
  - Dark Page Void: `#09090C`
  - Dark Borders: `#27272A` / `zinc-800`
- **Typography**:
  - English: `Inter`, `Playfair Display`, `JetBrains Mono`
  - Urdu: `Noto Nastaliq Urdu` with RTL typographical spacing and zero-peeking containers

---

## 2. Key Architecture Decisions
1. **Navbar Scroll Architecture**:
   - `Header.tsx` uses `sticky top-0 z-40` with `transition-transform duration-300 ease-out`.
   - Body & Html use `overflow-x: clip;` to preserve CSS `position: sticky`.
   - Any downward scroll past threshold (`delta > 2 && scrollY > 70`) hides the navbar for reading immersion.
   - Any upward scroll (`delta < 0`) immediately reveals the navbar anywhere on the site.
2. **Official External Systems**:
   - **Lab Reports**: Configured to open the verified official HMIS portal `http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx` in a new tab.
   - **Donations**: Direct redirect to official Alkhidmat Foundation payment gateway with Zakat Shariah verification.
3. **Donation Section Urdu Layout**:
   - Parent grid: `grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start`.
   - Column 1: `lg:col-span-5` (5 cols).
   - Column 2: `lg:col-span-7` (7 cols).
   - In both LTR and RTL, items sit side-by-side on desktop without vertical row stacking.
4. **Favicon**:
   - Sourced directly from `/media/branding/alkhidmat-raazi-hospital-logo.png` (trimmed square Alkhidmat Red Crescents emblem).
   - Deployed at `favicon-32x32.png`, `favicon.png`, `apple-touch-icon.png`, and `favicon.ico`.

---

## 3. Production Deployment (Vercel)
- **Project Name**: `raazi`
- **Primary Live Production URL**: [https://alkhidmat-raazi.vercel.app](https://alkhidmat-raazi.vercel.app)
- **Active Production Aliases**:
  - `https://alkhidmatraazi.vercel.app`
  - `https://raazi-rawalpindi.vercel.app`
  - `https://raazi-hospital.vercel.app`
  - `https://raazi-iota.vercel.app`
- **Domain Assignment Decision**: Global subdomain `raazi.vercel.app` was pre-claimed by an external team; per user instruction, `alkhidmat-raazi.vercel.app` is designated as primary live production domain.
- **Engine / Runtime**: Next.js 15.3.9 (Node.js 22.x, security patched).

---

## 4. Mobile Touch-Hover & Touch-Scrub Architecture
- **Engine Component**: `src/components/providers/TouchHoverProvider.tsx`
- **Tailwind Extension**: Custom variants in `tailwind.config.js` map `hover`, `group-hover`, and `group-hover/btn` to `[data-touch-hover="true"]` and `.touch-hover`.
- **Behaviors**:
  - **Press & Hold**: Resting a thumb or finger on any card, button, or link activates full hover elevation, border illumination, and child transforms without requiring a quick tap.
  - **Touch Scrubbing**: Swiping across the screen dynamically updates hover state to the component currently under the finger via rAF-throttled `document.elementFromPoint`.
  - **Clean Release**: All hover states fade away cleanly on finger lift, preventing mobile sticky-hover bugs.
  - **Context-Menu Shield**: Suppresses default OS action sheets during active hover previews.

---

## 5. Enterprise Production Security & Reliability Architecture
- **Grade A+ Security Headers**:
  - `Content-Security-Policy`: Restricts scripts, fonts, images, connections, media, and frames to trusted origins; blocks object embeds (`object-src 'none'`), frame injection (`frame-ancestors 'none'`), and base URI manipulation (`base-uri 'self'`).
  - `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload` (2-year HSTS with preload).
  - `X-Frame-Options`: `DENY` (anti-clickjacking).
  - `X-Content-Type-Options`: `nosniff` (MIME sniffing prevention).
  - `Referrer-Policy`: `strict-origin-when-cross-origin`.
  - `Permissions-Policy`: Disables hardware sensor access (`camera=(), microphone=(), geolocation=(), browsing-topics=(), payment=()`).
  - `Cross-Origin-Opener-Policy` & `Cross-Origin-Resource-Policy`: `same-origin`.
- **Edge Threat Shield & Scanner Probe Blocking**:
  - Intercepts and blocks malicious reconnaissance probes (`.env`, `.git`, `.aws`, `wp-admin`, `xmlrpc`, `phpmyadmin`, `actuator`, etc.) with `404 Not Found` and `X-Robots-Tag: noindex, nofollow` before touching server resources.
  - Path traversal and null byte injection shield blocks `%2e%2e`, `//`, `\`, and `%00`.
- **Sliding-Window Rate Limiting**:
  - Memory-bounded rate limiter protects API endpoints (40 req/min for search, 60 req/min for API, 180 req/min for navigation) with standard `429 Too Many Requests` and `Retry-After` headers.
- **RFC 9116 Vulnerability Disclosure**:
  - Serves official security disclosure standard at `/.well-known/security.txt`.
- **Production Health Check**:
  - Non-leaking operational health endpoint at `/api/health`.
- **Anti-Bot & Form Safeguards**:
  - Invisible honeypot traps (`raazi_patient_verification_token`) and interaction time thresholds (minimum 1.2s human threshold) in contact and grievance forms.
  - Form validation for Pakistani phone formats and alphanumeric MR numbers.
- **PWA Manifest & Schema.org Rich Snippets**:
  - Dynamic `/manifest.webmanifest` and Hospital Schema.org JSON-LD for search engine knowledge graph integration.
- **Production Error Boundaries**:
  - Localized and root error boundaries (`error.tsx`, `global-error.tsx`) that prevent stack trace leaks and provide emergency dialer shortcuts.

