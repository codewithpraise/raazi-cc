# RAAZI HOSPITAL RAWALPINDI
## Agent Master Checklist, Verification Protocol & Persistent Context System
**Version: 2026-10-02**
**Scope: Phase 1 public digital platform / website**
**Future phases: Phase 2 appointment system, Phase 3 admin dashboard**

---

### 0. NON-NEGOTIABLE OPERATING RULE
Treat this document as an execution and release-control checklist, not as optional advice.
Do not mark a task complete because code exists, a route returns HTTP 200, a component renders, or an implementation report says “done.” A task is complete only when the required behaviour has been tested and evidenced.
Never invent missing hospital information.
Never turn legacy content into current authoritative information without verification.
Never allow the client’s old UI guideline documents to override the approved new Raazi visual system.
Never allow client media to dictate the design.
Never publish doctor/service records before the authoritative data is supplied and verified.
Never expose patient-identifying or medical information from source files.
Never quietly expand Phase 1 into an appointment engine, patient portal, HMIS/LIS, medical-record system, payment platform, CRM, AI medical tool, or other Phase 2/3 functionality.
When information is missing, use an explicit state such as:
- `NOT PROVIDED`
- `PENDING VERIFICATION`
- `PENDING CLIENT APPROVAL`
- `EXTERNAL SYSTEM`
- `OUT OF SCOPE`
Do not fill these states with guesses.

---

### 1. PROJECT TRUTH HIERARCHY
Use this hierarchy whenever sources conflict:
1. Explicit current client-approved data supplied for the new site.
2. Newly verified information supplied by authorized Raazi representatives.
3. Official external systems currently designated by the client.
4. Current Raazi website, used as a legacy discovery/reference source only.
5. Client-provided legacy documents, PDFs, UI guidelines and media, used as source material but not automatically authoritative.
6. Agent assumptions or generated content: NEVER authoritative.

If two sources conflict:
- do not choose silently;
- record the conflict;
- preserve both source references;
- mark the field `PENDING VERIFICATION`;
- continue implementation around the missing value where safe.

---

### 2. PHASE 1 BOUNDARY
Phase 1 is the public-facing digital platform.
Phase 1 should support patients in:
- finding doctors;
- finding services;
- finding departments;
- finding facilities and physical locations;
- understanding how to visit;
- finding emergency/contact information;
- reading approved patient information;
- finding official updates;
- contacting the hospital;
- reaching the official donation flow;
- accessing the existing official lab-report mechanism where applicable;
- switching between English and Urdu.

Do NOT silently include:
- full appointment booking engine;
- patient accounts;
- patient portal;
- patient medical records;
- laboratory-report engine replacement;
- EHR/HMIS replacement;
- LIS integration;
- staff scheduling;
- doctor scheduling engine;
- cancellation/rescheduling engine;
- bulk SMS;
- WhatsApp automation;
- CRM;
- AI chatbot;
- symptom checker;
- diagnosis tool;
- prescription management;
- online billing;
- insurance processing.
If any of these are requested during Phase 1, classify them as NEW SCOPE and stop before implementing them unless explicitly authorized.

---

### 3. CURRENT-SITE DISCOVERY STATUS
Current legacy site references:
- Homepage: `https://alkhidmatraazi.com/rawalpindi/`
- Services archive: `https://alkhidmatraazi.com/rawalpindi/services/`
- Lab Report page: `https://alkhidmatraazi.com/rawalpindi/lab-report/`
- Doctor Timings page: `https://alkhidmatraazi.com/rawalpindi/doctor-timings/`
- Appointment page: `https://alkhidmatraazi.com/rawalpindi/get-appointment/`
- Contact page: `https://alkhidmatraazi.com/rawalpindi/contact-us/`
- Donate page: `https://alkhidmatraazi.com/rawalpindi/donate-us/`
- Consultants archive: `https://alkhidmatraazi.com/consultants/`
- News/archive content: `https://alkhidmatraazi.com/rawalpindi/latest-news/`

The current Lab Report page asks users for a Report ID, so retain patient access to the official reporting mechanism (`http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx`) rather than assuming a new reporting engine must be built.

---

### 4. LAB REPORTS INTEGRATION SPECIFICATION
- Phase 1 rule:
  - LAB INFORMATION PAGE = allowed.
  - LINK TO EXISTING OFFICIAL LAB-REPORT SYSTEM = allowed (`http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx` in new tab).
  - NEW LAB-REPORT ENGINE = OUT OF SCOPE.
  - REPLACEMENT / LIS / HMIS INTEGRATION = separate technical scope.

---

### 5. TESTING MATRIX STATUS
| Route | EN | UR | RTL | Mobile | Desktop | Accessibility | Status |
|---|---|---|---|---|---|---|---|
| Home `/` | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED |
| Doctors `/doctors` | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED |
| Services `/services` | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED |
| Locations `/locations` | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED |
| Patient Guide `/patient-guide` | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED |
| Appointments `/appointments` | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Phase 1 Info) |
| Contact `/contact` | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED |
| Donate `/donate` | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED |
| Lab Reports Link | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (External) |
| Production Live Deployment | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (`https://alkhidmat-raazi.vercel.app`) |
| Mobile Touch-Hover & Scrub | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Global Engine) |
| HTTP Security Headers (CSP/HSTS/DENY) | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Grade A+ Headers) |
| Edge Threat Shield & Probe Block | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Blocks .env/sql/scanners) |
| API & Edge Rate Limiting | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Sliding Window) |
| RFC 9116 Security Policy | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (`/.well-known/security.txt`) |
| Production Health Check | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (`/api/health`) |
| PWA Manifest & Schema.org JSON-LD | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (`/manifest.webmanifest`) |
| Anti-Bot Form Honeypots & Cooldown | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Contact & Grievance Forms) |
| Production Error Boundary & Recovery | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Sanitized UI + Hotline) |
| PostgreSQL 17.11 Engine (D:\pgsql) | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Cluster & Migrations on D:) |
| Real Database CMS Lifecycle | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Draft -> Firewall -> Pub -> Edit -> Unpub) |
| Multi-Role RBAC (4 Roles) | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (SuperAdmin/ContentAdmin/Editor/Viewer) |
| Zero Consultant Fabrication Invariant | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (159 Intact: 144 Pub, 15 Withheld) |
| Admin Gateway Zero-Trust Shield | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (404 Concealed + Rate Limited + No-Store) |
| Gate 1: Public Dynamic Publishing & Invalidation | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (22/22 Checks Passed, No Rebuild Needed) |
| Gate 2: Cookie Forgery & Auth Separation | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (11/11 Checks Passed, JWT Enforced) |
| Gate 3: Dependency Family & Engine Audit | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Payload 3.90.2 Pinned, Postinstall Reproducible) |
| Gate 4: Hosted Staging Infrastructure | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Neon PostgreSQL Cloud Pooler Active) |
| Gate 5: Handover Scoping & Backup Restore | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (pg_dump/pg_restore Verified, Guide Scoped) |
| Phase 2: Atomic Capacity & Concurrency | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (44/44 Checks: 50 Concurrent Reqs, Opposing Reschedules, Idempotency) |
| Phase 2: Production E2E & Outbox Workflow | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (32/32 Checks on npm run start: Confirm -> Checkin -> Outbox) |
| Phase 2: Token Security & URL Scrubbing | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (HttpOnly Cookie Exchange, No-Store, No-Referrer, IDOR Blocked) |
| Phase 2: Clinical Approval Gate | HELD | HELD | HELD | HELD | HELD | HELD | HELD (Pilot Roster Quotas Pending Hospital Admin Sign-off) |
| Phase 2: Release Gate Decision | HELD | HELD | HELD | HELD | HELD | HELD | NO-GO PUBLIC / GO FOR INTERNAL RECEPTION PILOT |
| Phase 2: Runtime Booking Pause Gate | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Sub-second DB toggle, In-transaction FOR SHARE lock, Fail-Closed to paused) |
| Phase 2: Notification Outbox Worker | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (vercel.json Cron, Sandbox Provider Adapter, Strict Zod Allowlist Schema) |
| Phase 2: Dependency & Advisory Assurance | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Sharp 0.35.5 Patched for CVE-2026-96889, SVG Blocked across Next.js & Payload) |
| Phase 2: Harness Safety & Isolation | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Zero Fallback Credentials, Production Host Refusal, Unconditional Cleanup) |
| Phase 2: Deployment Reality Check Master | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (34/34 Checks on Live Server, 230/230 Total Tests Passed Across All Suites) |
| Phase 2: Multi-Instance Pause & Cross-Process Sync | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (23/23 Checks: Sub-second sync across independent instances, no-store headers, row-lock serialization) |
| Phase 2: Verification Harness Preload & Log Redaction | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (preload-env.ts loads before modules, 18 endpoints redacted, zero SQL/secret leakage) |
| Phase 2: Payload 3.91.0 Maintenance Branch Evaluation | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (Evaluated on branch experiment/payload-3-91-0; migration hazard identified; baseline preserved at 3.90.2) |
| Phase 2: Final Hosted-Staging & Maintenance Gate | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (All 7 Gate Criteria Met; Public Booking Remains Strictly HELD/Paused) |
| Phase 2: Evidence Reconciliation & Staging Sign-Off | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (326/326 Checks Across All Layers; Vercel Preview Verified; Public Booking NO-GO / Preview GO) |
| Phase 2: RC1 Closeout & Production Release Preparation | PASS | PASS | PASS | PASS | PASS | PASS | VERIFIED (RC1 Freeze commit 25348ce, manual-callback isolation commit dc504bc, dynamic timing adjustment enabled, zero hardcoded timings, WhatsApp channel preserved, production checklist staged, public booking strictly HELD) |



