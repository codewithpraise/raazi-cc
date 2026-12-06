# Alkhidmat Raazi Hospital Rawalpindi — Phase 2 Appointment System
## RC1 Closeout & Controlled Production Release Preparation Package

**Governing Baseline:** Release Candidate 1 (`v1.0.0-rc.1`), Commit [`25348ce`](file:///d:/raazi/raazi-platform)  
**Maintenance & Safeguard Commit:** [`dc504bc`](file:///d:/raazi/raazi-platform)  
**Classification:** Operational Handover / Clinical Governance / Production Release Gate  
**Public Booking Gate Status:** **`PUBLIC_APPOINTMENT_BOOKING_ENABLED=false`** & **`PUBLIC_BOOKING_RUNTIME_SWITCH=paused`** (**STRICT NO-GO / HELD**)  
**Hospital Directive:** *"Don't add timings for anybody, they're not accurate yet. Keep WhatsApp channel link for doctor cards. Give admin the ability to adjust timings of doctors accordingly. Doctor days and timings aren't fixed, they keep changing so don't hardcode anything like that."*

---

## 1. State Separation & Operational Status Definition

Pursuant to hospital governance requirements, the system strictly recognizes **three non-equivalent operational states**:

```
╔══════════════════════════════════════════════════════════════════════════════════╗
║                    THREE-TIER OPERATIONAL STATE SEPARATION                      ║
╠══════════════════════════════════════════════════════════════════════════════════╣
║                                                                                  ║
║  STATE 1: RC1 TESTED (STAGING PREVIEW)                     → STATUS: PASS (100%) ║
║  • Target: https://raazi-ohftn13gd-alpaca11.vercel.app                           ║
║  • Database: Isolated raazi_staging (326 / 326 automated checks passed)          ║
║  • Purpose: Internal review, staff training, and clinical demonstration only.    ║
║                                                                                  ║
║  STATE 2: PRODUCTION DEPLOYED (BOOKING DISABLED)           → STATUS: STAGED      ║
║  • Target: Production domain (Clean neondb, zero test fixtures)                  ║
║  • Release Gates: PUBLIC_APPOINTMENT_BOOKING_ENABLED = false                     ║
║                   PUBLIC_BOOKING_RUNTIME_SWITCH      = paused                    ║
║  • Public Surface: Availability returns 0 slots, booking returns HTTP 503.       ║
║  • Doctor Timings: No hardcoded hours; WhatsApp channel preserved for live info. ║
║                                                                                  ║
║  STATE 3: PUBLIC BOOKING ENABLED                           → STATUS: HELD        ║
║  • Pre-requisites: Written Medical Director approval, admin-configured timings, ║
║                    reception coverage sign-off, and pilot clinic activation.     ║
║  • CANNOT be treated as equivalent to State 1 or State 2.                        ║
║                                                                                  ║
╚══════════════════════════════════════════════════════════════════════════════════╝
```

---

## 2. Pilot Roster Discrepancy Resolution & Clinical Approval Matrix

### 2.1 Governance Policy on Doctor Timings & Schedules
1. **No Hardcoded Timings:** As directed by hospital administration, **no doctor timings or days have been hardcoded or fixed**. Previous documentation contains preliminary/fluctuating hours that are not yet accurate.
2. **Dynamic Admin Adjustment:** Administrators and Clinic Coordinators possess dynamic scheduling controls via Payload CMS (`Doctors` collection > `OPD Schedule` tab) and the Phase 2 Staff Schedule API (`/api/appointments/staff/schedule`). Admins can select, adjust, and revise clinic timings and days on their own whenever schedules are finalized.
3. **WhatsApp Channel Preservation:** Doctor cards across the platform preserve the official verified WhatsApp Channel link ([https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w](https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w)). Patients are informed that daily consultant rosters and live timings are published on WhatsApp.

### 2.2 Authoritative Pilot Clinic Approval Matrix

Before any pilot clinic can be unlocked, the Medical Director must complete and sign this matrix. Synthetic demonstration names (`Dr. Tahir Naveed`, `Dr. Sumaira Farooq`, `Dr. Farzana Kausar`) are permanently revoked.

| Clinic Code | Department & Location | Authoritative Doctor Candidates (from Master Roster) | Assigned Doctor ID | Physical Clinic Room | Clinic Schedule & Days | Capacity & Quota | Required Approval Evidence | Approval Status |
|:---|:---|:---|:---:|:---:|:---:|:---:|:---|:---:|
| **`PILOT-CARDIO-01`** | **Cardiology**<br>Location: R-6 (Surgical Block) | • **Dr Muhammad Afzal Abbasi** (`doc-m-afzal-abbasi`)<br>• **Asso Prof Dr Muhammad Abdul Wahab** (`doc-muhammad-abdul-wahab`)<br>• **Dr Rizwan Ahmed** (`doc-rizwan-ahmed`)<br>• **Dr Ghulam Abbas** (`doc-ghulam-abbas`)<br>• **Dr Naima Shehzadi Qazi** (`doc-naima-shehzadi-qazi`)<br>• **Dr Muhammad Waleed Hassan** (`doc-m-waleed-hassan`) | *[To be selected by Admin]* | *[To be assigned, e.g. Room 12]* | **DYNAMIC / UNASSIGNED**<br>*(Admin configures via Staff Portal when finalized)* | Slot: 15 min<br>Max: 8 pts/session<br>Buffer: 15 min | Medical Director signed pilot authorization memorandum | **HELD**<br>(`approved_at = null`) |
| **`PILOT-PEDIA-01`** | **Pediatrics**<br>Location: R-10 (Children Hospital) / R-2 / R-5 | • **Dr Naveed Butt** (`doc-dr-naveed-butt`, R-5)<br>• **Dr Arooba Idris** (`doc-arooba-idris`, R-10)<br>• **Dr Beenish Jabeen** (`doc-beenish-jabeen`, R-10)<br>• **Dr Bilal Ahmed** (`doc-bilal-ahmed`, R-2)<br>• **Dr Madeeha Saleem** (`doc-madeeha-saleem`, R-2)<br>• **Dr Mubarak Khan** (`doc-mubarak-khan`, R-2)<br>• **Dr Muhammad Amir Ali Khan** (`doc-muhammad-amir-ali-khan`, R-10)<br>• **Dr Qurat Ul Ain** (`doc-qurat-ul-ain-peads`, R-2)<br>• **Dr Said Ali Shah** (`doc-said-ali-shah`, R-10) | *[To be selected by Admin]* | *[To be assigned, e.g. Room 4]* | **DYNAMIC / UNASSIGNED**<br>*(Admin configures via Staff Portal when finalized)* | Slot: 15 min<br>Max: 10 pts/session<br>Buffer: 15 min | Medical Director signed pilot authorization memorandum | **HELD**<br>(`approved_at = null`) |
| **`PILOT-GYNAE-01`** | **Obstetrics & Gynaecology**<br>Location: R-5 (Gyne Block) | • **Dr Raffia Shahid** (`doc-dr-raffia-shahid`)<br>• **Dr Aisha Hassan** (`doc-aisha-hassan`)<br>• **Dr Naila Haseeb** (`doc-naila-haseeb`)<br>• **Dr Saba Ahtesham** (`doc-saba-ahtesham`)<br>• **Dr Shazia Tabassum** (`doc-shazia-tabassum`)<br>• **Dr Sobia Luqman** (`doc-sobia-luqman`)<br>• **Dr Shahida Farrakh** (`doc-shahida-farrakh`)<br>• **Dr Saira Lateef Mufti** (`doc-saira-lateef-mufti`)<br>• **Dr Shifa Ghazanfar** (`doc-shifa-ghazanfar`)<br>• **Dr Hina Gul** (`doc-hina-gul`)<br>• **Dr Nighat Naheed** (`doc-nighat-naheed`)<br>• **Dr Amara Arooj** (`doc-amara-arooj`)<br>• **Dr Farah Deeba** (`doc-farah-deeba`)<br>• **Dr Javaria Gulzar** (`doc-javaria-gulzar`)<br>• **Dr Tahira Khalid** (`doc-tahira-khalid`)<br>• **Dr Zarqa Riaz** (`doc-dr-zarqa-riaz`) | *[To be selected by Admin]* | *[To be assigned, e.g. Room 2]* | **DYNAMIC / UNASSIGNED**<br>*(Admin configures via Staff Portal when finalized)* | Slot: 15 min<br>Max: 8 pts/session<br>Buffer: 15 min | Medical Director signed pilot authorization memorandum | **HELD**<br>(`approved_at = null`) |

---

## 3. Client Production Deployment & Environment Separation

### 3.1 Environment Separation Architecture

| Architectural Layer | Protected Staging Preview | Client Production Environment |
|:---|:---|:---|
| **Target URL** | `https://raazi-ohftn13gd-alpaca11.vercel.app` | `https://raazihospital.com` (or production hostname) |
| **Hosting Account** | Vercel (Developer / Preview Tier) | Vercel Pro (Commercial Tier with SLA & 1-minute crons) |
| **Cloud Database** | `raazi_staging` on Neon Singapore (`ap-southeast-1`) | `neondb` on Neon Singapore (`ap-southeast-1`) |
| **Database Data State** | Populated with isolated preview test fixtures | Authoritative hospital data only — **ZERO test fixtures** |
| **Test Harness Safety** | `ALLOW_TEST_HARNESS_EXECUTION=true` | `ALLOW_TEST_HARNESS_EXECUTION=false` (or Unset) |
| **Vercel Protection** | Protected by Vercel Authentication Bypass Header | Publicly accessible static pages; Protected Admin/Portal |

### 3.2 Production Secrets & Isolation Audit
Every secret in production must be independently generated with 64-character cryptographic entropy:
- `PAYLOAD_SECRET`: High-entropy 64-character hex string (independent from staging).
- `ADMIN_ACCESS_SECRET`: High-entropy 64-character hex string.
- `CRON_SECRET`: High-entropy 64-character hex string (Bearer token for `/api/appointments/cron/outbox`).
- `DATABASE_URI`: Dedicated connection pooler URI pointing to production `neondb` with `sslmode=require`.

### 3.3 Database Backup & Disaster Recovery
1. **Neon Continuous WAL PITR:** Production database maintains 7-day continuous Point-in-Time Recovery. If an operational failure occurs, database state can be restored to any second.
2. **Pre-Migration Snapshot:** Before executing any DDL, execute a logical snapshot:
   ```bash
   pg_dump --clean --if-exists --no-owner --no-privileges "$DATABASE_URI" > raazi_prod_backup_preflight.sql
   ```
3. **Migration Sequence:**
   - Step 1: Run Payload CMS core migrations: `npx tsx scripts/run-initial-migration.ts`.
   - Step 2: Apply additive appointment schema DDL: `npx tsx scripts/run-appointment-migrations.ts`.
   - Step 3: Confirm `push: false` policy in [src/payload/payload.config.ts](file:///d:/raazi/raazi-platform/src/payload/payload.config.ts).
   - Step 4: Confirm runtime control row exists and is paused:
     ```sql
     INSERT INTO app_runtime_controls (key, value, updated_by) 
     VALUES ('PUBLIC_BOOKING_RUNTIME_SWITCH', 'paused', 'deployment-preflight') 
     ON CONFLICT (key) DO UPDATE SET value = 'paused';
     ```

---

## 4. Production Notification Model & Manual Telephone Callback Pilot

### 4.1 Architecture & Anti-Spoofing Safeguards
Because no commercial PTA-licensed telecom SMS aggregator is active, the pre-launch pilot operates under a **Limited Manual-Callback Pilot**.

Recent commits have enforced strict safeguards:
1. **Manual Callback Isolation:** Outbox entries created with channel `manual_callback` (or when `NOTIFICATION_PROVIDER=manual_callback`) are inserted directly with `status = 'manual_followup_needed'`.
2. **Sandbox Provider Defense:** In [src/lib/appointments/outbox-processor.ts](file:///d:/raazi/raazi-platform/src/lib/appointments/outbox-processor.ts), the query claiming outbox items strictly excludes `channel = 'manual_callback'`:
   ```sql
   AND channel != 'manual_callback'
   ```
   Furthermore, `dispatchMessageToProvider` throws `MANUAL_FOLLOWUP_REQUIRED` if invoked with `manual_callback`.
3. **Anti-False Delivery Guarantee:** The sandbox provider **CANNOT mark manual follow-up work as 'sent' or 'delivered'**. Manual callbacks remain permanently visible in the staff follow-up queue until marked resolved by a human receptionist.

### 4.2 Operational SLA & Escalation Protocol
- **Accountable Owner:** Reception & Patient Triage Supervisor.
- **Callback SLA:** **Maximum 30 minutes** from patient booking intake to telephone call.
- **Overdue Escalation:**
  - The worker query tallies `deadLetterCount` (`status = 'manual_followup_needed'`).
  - If any item is queued > 15 minutes or in dead letter, `hasOverdueAlert: true` is returned on every cron execution.
  - The reception supervisor receives dashboard alerts if callbacks exceed 30 minutes.

### 4.3 Outbox Scheduler Arrangement
- **Vercel Pro:** Scheduled at `* * * * *` (every 60 seconds) in `vercel.json`.
- **External Cron Alternative (if Vercel Hobby):** Trigger `POST https://raazihospital.com/api/appointments/cron/outbox` with header `Authorization: Bearer <CRON_SECRET>` every 60 seconds via AWS EventBridge, Upstash QStash, or on-premise crontab.

---

## 5. Controlled Production Deployment & Read-Only Smoke Checks

### 5.1 Deployment Execution with Booking Disabled
1. Verify working tree is clean at commit [`dc504bc`](file:///d:/raazi/raazi-platform).
2. Set production environment variables in Vercel. Ensure `PUBLIC_APPOINTMENT_BOOKING_ENABLED=false`.
3. Deploy to production:
   ```bash
   npx vercel deploy --prod --token <VERCEL_TOKEN>
   ```

### 5.2 Read-Only & Disabled-Booking Smoke Verification
Execute read-only verification checks without creating unsolicited patient records or mutating production tables:

```bash
# 1. Health check verification
curl -s -f https://<prod-domain>/api/health
# Expected: {"status":"healthy","database":"connected",...}

# 2. Public availability verification (Must return 0 slots, bookingEnabled: false)
curl -s https://<prod-domain>/api/appointments/availability
# Expected: {"success":true,"bookingEnabled":false,"count":0,"slots":[]}

# 3. Direct booking rejection verification (Must reject with HTTP 503)
curl -s -X POST https://<prod-domain>/api/appointments/book \
  -H "Content-Type: application/json" \
  -d '{"slot_id":999999,"patient_name":"Smoke Check","patient_phone_e164":"+923001234567","preferred_channel":"phone","preferred_locale":"en","is_minor":false,"booking_source":"public_web"}'
# Expected: HTTP 503 {"success":false,"code":"PUBLIC_BOOKING_DISABLED"}

# 4. Outbox cron authorization check
curl -s -o /dev/null -w "%{http_code}" https://<prod-domain>/api/appointments/cron/outbox
# Expected: HTTP 401 (Unauthorized without Bearer token)

# 5. Outbox cron authorized execution check
curl -s -X POST https://<prod-domain>/api/appointments/cron/outbox \
  -H "Authorization: Bearer <CRON_SECRET>"
# Expected: HTTP 200 {"success":true,"processed":0,"hasOverdueAlert":false,...}
```

---

## 6. Formal Clinical Approval & Controlled Pilot Scope

### 6.1 Clinical Activation Gate Protocol
No clinic session may be activated automatically. Before any session is enabled:
1. Medical Director signs the Pilot Clinic Authorization Memorandum.
2. In the production database, the session is explicitly linked to the selected clinician:
   ```sql
   UPDATE clinic_sessions 
   SET 
     doctor_id = <CHOSEN_DOCTOR_ID>,
     doctor_name_snapshot = '<DOCTOR_FULL_NAME>',
     approval_status = 'APPROVED',
     approved_by = 'Medical Director (Dr. Tahir Naveed)',
     approved_at = NOW(),
     updated_at = NOW()
   WHERE session_code = 'PILOT-CARDIO-01';
   ```

### 6.2 Smallest Initial Pilot Scope
To ensure strict clinical safety, the pilot starts with the **smallest possible scope**:
- **Scope:** Exactly **ONE** clinic session (e.g. Cardiology OPD with 1 attending consultant).
- **Daily Capacity:** Maximum **8 patient bookings** per day.
- **Reception Staffing:** Minimum 2 front-desk receptionists on active duty during clinic hours.
- **Patient Confirmation Copy:**
  - *"Thank you for your appointment request. This clinic is operating under our introductory reception pilot. Our front-desk coordinator will contact you by telephone within 30 minutes to confirm your token and arrival time. For live consultant OPD timings, please visit our official WhatsApp Channel."*
- **Emergency Pause Drill:** Reception supervisor and IT lead verify that toggling `PUBLIC_BOOKING_RUNTIME_SWITCH = 'paused'` takes effect in < 600ms.

---

## 7. Emergency Rollback Instructions

If clinical anomalies, scheduling conflicts, or operational issues arise, execute rollback in order of severity:

### Level 1: Dynamic Sub-Second Emergency Pause (< 600ms)
Halts all booking creation across serverless instances instantly without redeployment:
```sql
UPDATE app_runtime_controls 
SET value = 'paused', updated_by = 'emergency-operator', updated_at = NOW() 
WHERE key = 'PUBLIC_BOOKING_RUNTIME_SWITCH';
```

### Level 2: Infrastructure Gate Lock (1–2 minutes)
Set `PUBLIC_APPOINTMENT_BOOKING_ENABLED=false` in Vercel project environment settings.

### Level 3: Vercel Instant Rollback (10–30 seconds)
Reverts production routing to the previous stable deployment:
```bash
npx vercel rollback <PREVIOUS_DEPLOYMENT_ID> --token <VERCEL_TOKEN>
```

---

## 8. Final Sign-Off Summary & Verification Registry

| Parameter | Official Value | Audit Verification |
|:---|:---|:---|
| **Release Candidate Tag** | `v1.0.0-rc.1` | Tagged on `main` |
| **Tested Git Baseline Commit** | [`25348ce88937163c220779dbc1d6018f68466e78`](file:///d:/raazi/raazi-platform) | 326 / 326 automated checks passed (100%) |
| **Notification Safeguards Commit** | [`dc504bca612cfa230a84dff989a5015e5d1656bc`](file:///d:/raazi/raazi-platform) | `manual_callback` isolation & dynamic timings |
| **Staging Preview Deployment ID** | `dpl_Gm1MNRRsfqpXfH5kCnUTrCcX3NFQ` | Deployed on Vercel AWS IAD1 (Node.js 22.x) |
| **Staging Database Target** | `raazi_staging` | Isolated Neon Cloud Singapore DB |
| **Production Database Target** | `neondb` | Isolated Neon Cloud Singapore DB (Clean, zero test fixtures) |
| **Production Release Lock** | `PUBLIC_APPOINTMENT_BOOKING_ENABLED=false` | Fail-closed hard lock active |
| **Dynamic Runtime Switch** | `PUBLIC_BOOKING_RUNTIME_SWITCH=paused` | Fail-closed dynamic lock active |
| **Doctor Timings Policy** | **Dynamic / Admin-Adjusted** | **Zero hardcoded timings; WhatsApp Channel link preserved** |
| **Notification Model** | **Limited Manual-Callback Pilot** | **Visible in staff callback queue; cannot be marked delivered by sandbox** |
| **Public Booking Verdict** | **STRICT NO-GO (HELD)** | **Approved for internal testing & clinical review only** |

```
╔══════════════════════════════════════════════════════════════════════════════════╗
║                          FINAL AUTHORIZATION GATE                                ║
╠══════════════════════════════════════════════════════════════════════════════════╣
║                                                                                  ║
║  PUBLIC APPOINTMENT BOOKING:                                                     ║
║  STATUS: STRICT NO-GO (HELD)                                                     ║
║  The release lock remains closed. It may be opened ONLY following written       ║
║  approval from the Medical Director, completion of the clinical approval        ║
║  matrix, and execution of the controlled pilot deployment checklist.             ║
║                                                                                  ║
╚══════════════════════════════════════════════════════════════════════════════════╝
```
