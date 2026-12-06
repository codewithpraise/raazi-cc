# Alkhidmat Raazi Hospital Rawalpindi — Phase 2 Appointment System
## Production Handover Package & Operator Runbook

**Document Version:** 1.0.0 (Release Candidate Freeze)  
**Classification:** Operational / Healthcare Administration  
**Target Platform:** Next.js 15.5.28 on Vercel + Neon Cloud PostgreSQL Singapore (`ap-southeast-1`)  
**Baseline Release Lock:** `PUBLIC_APPOINTMENT_BOOKING_ENABLED=false` and `PUBLIC_BOOKING_RUNTIME_SWITCH=paused`

---

## 1. Production Deployment Checklist

This checklist must be executed sequentially by the Lead Systems Architect during the scheduled production maintenance window.

### Phase 1: Pre-Flight & Prerequisites
- [ ] **1.1 Medical Director Sign-off:** Confirm written clinical approval memorandum is on file for the pilot clinic sessions (`PILOT-CARDIO-01`, `PILOT-PEDIA-01`, `PILOT-GYNAE-01`).
- [ ] **1.2 Repository State:** Ensure local and CI/CD working tree is clean on `main` at frozen commit `7334db4` (or latest RC commit).
- [ ] **1.3 Dependency Lockfile:** Confirm `package-lock.json` has `sharp@0.35.5`, `next@15.5.28`, and `payload@3.90.2`.
- [ ] **1.4 Staging Verification:** Confirm all 326 automated checks pass on staging (`npm run test:preview` or equivalent).
- [ ] **1.5 Production Database Backup:** Perform a full logical snapshot of `neondb` via Neon Console or `pg_dump` prior to any schema application.

### Phase 2: Production Environment Configuration
Verify that the following production environment variables are configured in Vercel:

| Environment Variable | Required Production Setting | Purpose |
|:---|:---|:---|
| `DATABASE_URI` | `postgres://<DB_USER>:<DB_PASSWORD>@<DB_HOST>/<DB_NAME>?sslmode=require` | Production database connection string |
| `PAYLOAD_SECRET` | 64-character high-entropy secret | Payload CMS JWT session encryption |
| `ADMIN_ACCESS_SECRET` | 64-character high-entropy secret | CMS administrative gateway authentication |
| `CRON_SECRET` | 64-character high-entropy secret | Bearer token for `/api/appointments/cron/outbox` |
| `PUBLIC_APPOINTMENT_BOOKING_ENABLED` | **`false`** (Until formal release operation) | Master infrastructure release lock |
| `NOTIFICATION_PROVIDER` | `sandbox` (or live telecom aggregator when procured) | Outbound SMS delivery provider |
| `NEXT_PUBLIC_APP_URL` | `https://raazihospital.com` (or production hostname) | Canonical public URL |
| `ALLOW_TEST_HARNESS_EXECUTION` | **DO NOT SET (or `false`)** | Refuses test harness mutation in production |

### Phase 3: Database Migration Execution
Execute the non-destructive appointment schema DDL against production `neondb`:
```bash
# 1. Verify connection and current table inventory
npx tsx scripts/check-prod-db.ts

# 2. Run additive appointment migrations (push: false enforced)
npx tsx scripts/run-appointment-migrations.ts

# 3. Confirm baseline runtime control row exists and is paused
# SQL: SELECT key, value FROM app_runtime_controls WHERE key = 'PUBLIC_BOOKING_RUNTIME_SWITCH';
# Expected: 'paused'
```

### Phase 4: Production Build & Deployment
```bash
# Deploy release candidate to production target
npx vercel deploy --prod --token <VERCEL_TOKEN>
```
Record the resulting production deployment URL and deployment ID.

### Phase 5: Post-Deployment Smoke Verification (Release Lock Still Closed)
- [ ] `GET https://<prod-domain>/api/health` returns HTTP 200 `status: "healthy"`.
- [ ] `GET https://<prod-domain>/api/appointments/availability` returns HTTP 200, `bookingEnabled: false`, `count: 0`, and `Cache-Control: no-store`.
- [ ] `POST https://<prod-domain>/api/appointments/book` returns HTTP 503 `code: "PUBLIC_BOOKING_DISABLED"`.
- [ ] `POST https://<prod-domain>/api/admin-users/login` successfully authenticates administrative staff.
- [ ] `POST https://<prod-domain>/api/appointments/cron/outbox` rejects anonymous calls with HTTP 401 and accepts `Bearer <CRON_SECRET>` with HTTP 200.

### Phase 6: Controlled Pilot Release Operation (Only When Authorized)
1. Medical Director authorizes clinic opening.
2. In production database, link approved doctors to pilot sessions:
   ```sql
   UPDATE clinic_sessions SET approval_status = 'APPROVED', approved_at = NOW() WHERE session_code = 'PILOT-CARDIO-01';
   ```
3. Update Vercel environment: `PUBLIC_APPOINTMENT_BOOKING_ENABLED=true` and redeploy or reload.
4. Toggle dynamic runtime switch via authenticated staff portal or direct SQL:
   ```sql
   UPDATE app_runtime_controls SET value = 'active', updated_by = 'operations-lead', updated_at = NOW() WHERE key = 'PUBLIC_BOOKING_RUNTIME_SWITCH';
   ```

---

## 2. Emergency Rollback Instructions

If unexpected clinical errors, database deadlocks, or security incidents occur, execute rollback in order of urgency:

### Level 1: Sub-Second Dynamic Emergency Pause (Zero Deployment Lag)
**Latency:** Immediate (< 600ms)  
**Effect:** Halts all public booking creation across all serverless instances immediately. Public users receive HTTP 503 `PUBLIC_BOOKING_DISABLED`.
```sql
-- Connect to Neon PostgreSQL and execute:
UPDATE app_runtime_controls 
SET value = 'paused', 
    updated_by = 'emergency-operator', 
    updated_at = NOW() 
WHERE key = 'PUBLIC_BOOKING_RUNTIME_SWITCH';
```
*Note: Due to the `SELECT ... FOR SHARE` in-transaction row lock, active in-flight booking attempts serialize against this update and fail closed.*

### Level 2: Infrastructure Gate Hard Lock
**Latency:** 1–2 minutes (Deployment environment propagation)  
**Effect:** Disables public booking at the infrastructure layer regardless of database state.
1. In Vercel Project Settings > Environment Variables, set:
   `PUBLIC_APPOINTMENT_BOOKING_ENABLED=false`
2. Promote a redeployment or trigger instant cache purge.

### Level 3: Vercel Instant Rollback
**Latency:** 10–30 seconds  
**Effect:** Instantly routes production domain traffic back to the prior stable deployment.
```bash
npx vercel rollback <PREVIOUS_STABLE_DEPLOYMENT_ID> --token <VERCEL_TOKEN>
```

---

## 3. Database Disaster Recovery Procedure

### 3.1 Neon Point-in-Time Recovery (PITR)
Neon Serverless Cloud automatically maintains continuous WAL logs for point-in-time recovery up to 7 days:
1. Navigate to **Neon Console** > Project `raazi-hospital` > Branches.
2. Click **Create Branch from Point in Time**.
3. Select the timestamp immediately prior to the incident (e.g. `2026-10-25 14:00:00 UTC`).
4. Name the branch `recovery-patch-YYYYMMDD`.
5. Point application environment variable `DATABASE_URI` to the recovery branch pooler connection string.

### 3.2 Cold Reconstitution from Schema DDL
If the database catalog is corrupted or lost:
1. Create a fresh PostgreSQL instance on Neon or AWS RDS.
2. Run core CMS migrations:
   ```bash
   npx tsx scripts/run-initial-migration.ts
   ```
3. Run appointment schema DDL:
   ```bash
   npx tsx scripts/run-appointment-migrations.ts
   ```
4. Re-seed authoritative consultant dataset:
   ```bash
   npx tsx scripts/seed-authoritative-data.ts
   ```
5. Confirm runtime switch is locked:
   ```sql
   INSERT INTO app_runtime_controls (key, value, updated_by) VALUES ('PUBLIC_BOOKING_RUNTIME_SWITCH', 'paused', 'disaster-recovery') ON CONFLICT (key) DO UPDATE SET value = 'paused';
   ```

---

## 4. Operator Runbook: Daily Procedures & Outbox Monitoring

### 4.1 Daily Monitoring Routine (Reception & IT Staff)
Every morning at 07:45 PKT prior to clinic commencement:
1. Log in to the administrative portal (`/admin` or `/portal`).
2. Verify system health at `/api/health`.
3. Check Outbox Queue status by inspecting operational metrics:
   ```bash
   curl -s -X POST https://<domain>/api/appointments/cron/outbox \
     -H "Authorization: Bearer <CRON_SECRET>"
   ```
4. Confirm response values:
   - `hasOverdueAlert`: must be `false`.
   - `deadLetterCount`: must be `0`.

### 4.2 Handling Stuck Worker Leases
If worker processes crash mid-flight, records remain in `status = 'sending'`:
- **Automatic Recovery:** The system automatically reclaims leases older than 5 minutes on the next worker cycle.
- **Manual Verification Query:**
  ```sql
  SELECT id, appointment_id, recipient, attempts, updated_at 
  FROM notification_outbox 
  WHERE status = 'sending' AND updated_at < NOW() - interval '5 minutes';
  ```

### 4.3 Dead-Letter Triage Protocol (`manual_followup_needed`)
When a message fails after 3 retry attempts (e.g. invalid phone format or telecom rejection), it moves to `status = 'manual_followup_needed'`.
**Reception Action:**
1. Receptionist queries the manual follow-up queue:
   ```sql
   SELECT o.id, o.recipient, o.payload, a.public_reference, a.patient_name, a.appointment_date, a.start_time
   FROM notification_outbox o
   JOIN appointments a ON o.appointment_id = a.id
   WHERE o.status = 'manual_followup_needed';
   ```
2. Receptionist dials the patient's phone number directly.
3. Receptionist confirms or reschedules the appointment verbally.
4. Receptionist updates the record in staff portal to mark callback resolved.

### 4.4 Urgent Doctor Absence & Clinic Closure
If an attending physician calls in sick or has an emergency:
1. Reception supervisor accesses `/portal/appointments/schedule`.
2. Selects the affected clinic session.
3. Clicks **Emergency Session Closure**.
4. The system executes atomic transaction:
   - Cancels unconfirmed pending requests.
   - Routes confirmed appointments to `needs_rescheduling` status.
   - Enqueues patient disruption notifications in `notification_outbox`.
   - Frees slot capacities.
   - Generates reception telephone callback task queue.

---

## 5. Staff Training Checklist

### 5.1 Front-Desk Receptionists & Call Center Operators
- [ ] **System Access:** Verify staff login credentials and 2-hour session expiration policy.
- [ ] **Appointment Discovery:** Understand the difference between confirmed appointments, pending requests, and cancelled slots.
- [ ] **Telephone Intake:** St<NEON_DB_HOST> workflow for creating a walk-in or telephone booking (`booking_source: 'reception_phone'` or `'reception_walkin'`).
- [ ] **Patient Consent:** Mandatory recording of patient/guardian consent prior to appointment confirmation.
- [ ] **Patient Check-In:** Verifying public reference (e.g. `RZ-8A2F9C`) and marking arrival in portal.
- [ ] **Manual Callback Handling:** Locating dead-letter queue items and completing telephone follow-ups within 30 minutes.

### 5.2 Clinic Coordinators & Department Heads
- [ ] **Roster Review:** Verifying weekly clinic timings and room allocations against physical hospital boards.
- [ ] **Capacity Management:** Setting slot duration (15 min) and maximum patients per session.
- [ ] **Schedule Revision Impact Preview:** Using `/api/appointments/staff/schedule/preview` to assess impact before approving clinic time revisions.
- [ ] **Doctor Substitution Protocol:** Entering authorized substitute clinician and policy reference (`policyAuthRef`).

### 5.3 Hospital IT Administrators
- [ ] **Runtime Pause Toggle:** Demonstrating immediate pause and reactivation of online booking.
- [ ] **Outbox Cron Dispatch Monitoring:** Verifying 60-second cron runner logs and alerting triggers.
- [ ] **Access Control Management:** Provisioning and revoking staff access via `admin-users` collection.
- [ ] **Emergency Contact Escalation:** Maintaining on-call contact details for hospital IT lead, database administrator, and reception supervisor.
