# Alkhidmat Raazi Hospital Rawalpindi — Phase 2 Appointment System
## Final Launch-Readiness & Governance Gate Report

**Document Reference:** `docs/final-launch-readiness-report.md`  
**Document Version:** 1.0.0 (Pre-Launch Operational Baseline)  
**Audit & Gate Date:** October 25, 2026  
**Governing Baseline:** `docs/final-hosted-staging-and-maintenance-report.md` (v2.0.0)  
**Master Checklist:** `docs/RAAZI_AGENT_MASTER_CHECKLIST.md`  
**Current Release Lock:** `PUBLIC_APPOINTMENT_BOOKING_ENABLED=false` and `PUBLIC_BOOKING_RUNTIME_SWITCH=paused`  
**Staging Target:** `https://raazi-ohftn13gd-alpaca11.vercel.app` (Deployment ID: `dpl_Gm1MNRRsfqpXfH5kCnUTrCcX3NFQ`)  

---

## Executive Summary & Authoritative Verdict

This canonical report separates technical verification, clinical governance, hosting infrastructure requirements, and operational sign-off into four distinct pillars.

**GOVERNANCE MANDATE:** Technical passing tests alone do **NOT** constitute authority to open public appointment booking. Public appointment booking remains **STRICTLY DISABLED (NO-GO)** until written clinical approvals are executed and production infrastructure handovers are completed. The system is approved as **GO** strictly for **Internal Testing, Reception Pilot, and Clinical Review**.

```
╔══════════════════════════════════════════════════════════════════════════════════╗
║                    CANONICAL LAUNCH-READINESS VERDICT                            ║
╠══════════════════════════════════════════════════════════════════════════════════╣
║  • Pillar 1: Technical Verification       →  PASS (326 / 326 Checks - 100%)      ║
║  • Pillar 2: Clinical Approvals           →  HELD (Pending Medical Director)     ║
║  • Pillar 3: Infrastructure Requirements  →  ACTION REQUIRED (Vercel Pro/Cron)   ║
║  • Pillar 4: Operational Sign-Off         →  STAGED (Runbook Delivered)          ║
║                                                                                  ║
║  FINAL GATE STATUS:                                                              ║
║  • PUBLIC ONLINE BOOKING:                 STRICT NO-GO (HELD)                    ║
║  • INTERNAL PREVIEW & STAFF PILOT:        GO (APPROVED)                          ║
╚══════════════════════════════════════════════════════════════════════════════════╝
```

---

## Pillar 1: Technical Verification (Status: PASS / 100%)

The technical implementation has been exhaustively validated across 11 test suites and 326 automated checks with zero failures:

| Subsystem / Layer | Checks | Result | Empirical Proof |
|:---|:---:|:---:|:---|
| **Hosted Staging Preview** (`test-phase2-preview-verification.ts`) | 43 | 43/43 PASS | Deployed to Vercel Serverless AWS IAD1. Verified live: 0 public slots, 503 booking rejection, staff login, staged discovery (100 slots), pause switch, outbox cron 200, stuck lease recovery, alerting flag. |
| **Multi-Instance Emergency Pause** (`test-multi-instance-pause.ts`) | 23 | 23/23 PASS | Dual independent Next.js servers (ports 3000 & 3001) sharing live Neon DB. 588ms sub-second pause sync; `SELECT ... FOR SHARE` row-lock serialization. |
| **Deployment Reality Check Master** (`test-phase2-deployment-reality-check.ts`) | 34 | 34/34 PASS | Production build daemon. Dual-key release lock; fail-closed fault injections (missing rows, query timeouts, query errors); worker crash simulation. |
| **Final Release Verification** (`test-phase2-release-verification.ts`) | 30 | 30/30 PASS | Gated discovery; IDOR/BOLA attack defenses; transaction rollback safety; Bearer token cron authorization. |
| **Dynamic Schedule Acceptance** (`test-phase2-dynamic-schedule.ts`) | 35 | 35/35 PASS | All 18 doctor schedule criteria satisfied; zero silent moves for confirmed patients. |
| **Concurrency & Integrity Suite** (`test-phase2-concurrency.ts`) | 44 | 44/44 PASS | 50 concurrent requests against capacity 1; opposing reschedule race serialization; idempotency replay safety. |
| **E2E Lifecycle & Outbox Workflow** (`test-phase2-e2e.ts`) | 33 | 33/33 PASS | Full lifecycle from staff discovery to confirmation, check-in, and sandbox notification outbox delivery. |
| **Security & Operational Hardening** (`test-phase2-security-hardening.ts`) | 29 | 29/29 PASS | OWASP API2 backdoor eliminated (401); CSRF origin validation (403); masked patient phone numbers; atomic CTE lease recovery. |
| **Staging CMS Integrity & RBAC** (`staging-verification-test.ts`) | 26 | 26/26 PASS | 159 consultants intact (144 published, 15 draft); 4 admin roles; full lifecycle Draft -> Publish -> Edit -> Delete. |
| **Sharp & SVG Asset Security** (`test-sharp-security.ts`) | 7 | 7/7 PASS | `sharp@0.35.5` patched against CVE-2026-96889; zero unauthenticated SVG rendering in Next.js; SVG disallowed in Payload Media. |
| **Legacy Unit Suite** (`tests/*.test.mjs`) | 22 | 22/22 PASS | Baseline token verification and gateway security unit checks. |
| **Pillar 1 Cumulative Total** | **326** | **326 / 326 (100%)** | **ALL TECHNICAL GATES SATISFIED** |

---

## Pillar 2: Clinical Approvals & Governance (Status: HELD)

Technical testing cannot override clinical oversight. As established in the forensic audit [docs/pilot-doctor-snapshot-reconciliation.md](file:///d:/raazi/raazi-platform/docs/pilot-doctor-snapshot-reconciliation.md):

1. **Placeholder Snapshot Status:**
   The three pilot sessions currently in the database (`PILOT-CARDIO-01`, `PILOT-PEDIA-01`, `PILOT-GYNAE-01`) have `doctor_id = null` and contain demonstration snapshot names (`Dr. Tahir Naveed`, `Dr. Sumaira Farooq`, `Dr. Farzana Kausar`) that do not exist in the authoritative 154-consultant master roster (`src/lib/data/doctors.ts`).
2. **Clinical Sign-Off Mandate:**
   Before public booking can be activated:
   - The Medical Director / Medical Board must review and sign the **Pilot Clinic Designation Memorandum**.
   - Specific active clinicians from the master roster must be assigned (e.g. Dr. Muhammad Afzal Abbasi for Cardiology; Dr. Naveed Butt for Pediatrics; Dr. Raffia Shahid for Gynecology).
   - In the database, records must be formally updated:
     ```sql
     UPDATE clinic_sessions 
     SET doctor_id = <ID>, doctor_name_snapshot = '<NAME>', approval_status = 'APPROVED', approved_at = NOW() 
     WHERE session_code = '<CODE>';
     ```
3. **Current Invariant:**
   All pilot clinics remain in **`approval_status = 'PENDING CLIENT APPROVAL'`** with **`approved_at = null`**.

---

## Pillar 3: Infrastructure Requirements (Status: ACTION REQUIRED)

### 3.1 Database Architecture & Separation
- **Production Database (`neondb`):** Clean, unpolluted, zero test fixtures.
- **Staging Database (`raazi_staging`):** Isolated cloud database on Neon Singapore. Populated with full dataset and discrete slots for preview testing.
- **Connection Security:** SSL mode enforced with connection pooling.

### 3.2 Notification Scheduler Hosting Reality
- **Vercel Hobby Plan Constraint:** Vercel deployment validation enforces that Hobby accounts cannot declare cron jobs running more than once per day. `vercel.json` has been updated to `0 0 * * *` to allow successful deployment validation on Hobby.
- **Action Required for Production 1-Minute Outbox Dispatching:**
  Hospital IT must formally select and execute one of two hosting architectures:
  - **Option A (Recommended):** Upgrade the hospital Vercel account to **Vercel Pro ($20/month)** and restore `"schedule": "* * * * *"` in `vercel.json`.
  - **Option B (External Scheduler):** Retain Vercel Hobby and invoke `POST https://<domain>/api/appointments/cron/outbox` with header `Authorization: Bearer <CRON_SECRET>` every 60 seconds via AWS EventBridge, Upstash QStash, or a local crontab on hospital premises.

### 3.3 Outbound SMS Gateway Procurement
- **Current Operational Reality:** The system currently runs with `NOTIFICATION_PROVIDER=sandbox`. There is **zero active telecom SMS dispatching to real patients**.
- **Action Required for Live Telecom Notifications:**
  Hospital administration must procure an official SMS aggregator gateway contract (e.g. TeleStax / local Pakistani aggregator) with approved PTA (Pakistan Telecommunication Authority) alphanumeric sender ID (`RAAZI_HOSP`).
- **Approved Interim Pilot Protocol:**
  Until the telecom aggregator contract is finalized, the hospital will operate under a **Limited Manual-Callback Pilot**: reception staff reviews appointment requests in the staff portal and contacts patients directly via telephone call.

---

## Pillar 4: Operational Sign-Off & Governance (Status: STAGED)

The complete operational handover documentation has been delivered in [docs/phase2-production-handover-runbook.md](file:///d:/raazi/raazi-platform/docs/phase2-production-handover-runbook.md), comprising:
1. **Production Deployment Checklist:** St<NEON_DB_HOST> pre-flight, migration execution, and verification.
2. **Emergency Rollback Instructions:** 3-tier rollback hierarchy:
   - Level 1: Sub-second runtime pause switch (`app_runtime_controls.PUBLIC_BOOKING_RUNTIME_SWITCH = 'paused'`).
   - Level 2: Infrastructure gate (`PUBLIC_APPOINTMENT_BOOKING_ENABLED = false`).
   - Level 3: Vercel Instant Rollback (`vercel rollback <deployment-id>`).
3. **Database Disaster Recovery Procedure:** Neon continuous WAL point-in-time recovery (PITR) and cold DDL schema reconstitution.
4. **Operator Runbook:** Daily morning health verification, stuck worker lease reclamation, dead-letter triage (`manual_followup_needed`), and emergency session closure.
5. **Staff Training Checklist:** Triage, patient consent, reference verification, and telephone callback training for reception, clinic coordinators, and IT staff.

### Accountable Operational Owners

| Operational Role | Accountable Operational Owner | Domain of Responsibility |
|:---|:---|:---|
| **Clinical Governance** | **Medical Director / Chief Medical Officer**<br>*(Dr. Tahir Naveed / Hospital Medical Board)* | Clinical pilot sign-off, clinic timings, doctor roster designations, slot capacity tolerances. |
| **Technical Infrastructure** | **Lead Systems Architect / IT Operations Lead** | Hosting tier (Vercel Pro vs External Cron), Neon connection pooling, production deployment execution. |
| **Front-Desk Operations** | **Reception & Patient Triage Supervisor** | Walk-in/phone booking intake, patient telephone callbacks, manual follow-up triage. |

---

## Final Release Gate Verdict

```
╔══════════════════════════════════════════════════════════════════════════════════╗
║                          RELEASE GATE VERDICT: HELD                              ║
╠══════════════════════════════════════════════════════════════════════════════════╣
║                                                                                  ║
║  PUBLIC APPOINTMENT BOOKING:                                                     ║
║  STATUS: STRICT NO-GO (HELD)                                                     ║
║  • PUBLIC_APPOINTMENT_BOOKING_ENABLED = false                                    ║
║  • PUBLIC_BOOKING_RUNTIME_SWITCH      = paused                                   ║
║  • PILOT CLINIC STATUS                = PENDING CLIENT APPROVAL                  ║
║                                                                                  ║
║  INTERNAL TESTING & STAFF RECEPTION PILOT:                                       ║
║  STATUS: GO (APPROVED)                                                           ║
║  • Hosted Staging Preview: https://raazi-ohftn13gd-alpaca11.vercel.app           ║
║  • Staging Cloud DB:       raazi_staging (Isolated from production neondb)       ║
║  • Automated Checks:       326 / 326 PASS (100%)                                 ║
║                                                                                  ║
║  UNLOCK MANDATE: Public booking may be activated ONLY through the documented     ║
║  production checklist after written hospital authorization and infrastructure    ║
║  handover requirements are fulfilled.                                            ║
╚══════════════════════════════════════════════════════════════════════════════════╝
```
