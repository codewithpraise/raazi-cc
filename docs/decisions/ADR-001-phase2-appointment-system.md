# ADR 001: Phase 2 Outpatient Appointment Engine Architecture & Operating Policy

**Status:** APPROVED FOR STAGING IMPLEMENTATION  
**Date Checked:** October 24, 2026  
**Auditor / Architect:** Principal Software Engineer, Security Architect & Operations Lead  
**Scope:** Alkhidmat Raazi Hospital Rawalpindi — Phase 2 Outpatient Appointment System  

---

## 1. Context & Operational Baseline

Alkhidmat Raazi Hospital Rawalpindi operates a high-volume outpatient department (OPD) with 159 consultant doctors across 9 clinical departments and 37 specialties. The current operational reality includes:
1. Significant walk-in volume (Counter 1 registration, token issuance).
2. Direct phone bookings via the hospital reception and UAN (`051-111-122-333`).
3. Doctor schedules that vary based on hospital emergency duty, academic rounds, and on-call trauma rosters.
4. Independent HMIS / manual registers currently used at reception.

Because the hospital does not yet have a bidirectional real-time API integration with the physical front-desk HMIS token counter, **advertising instantaneous guaranteed slots to online patients without front-desk coordination would risk severe overbooking, patient frustration, and clinical disruption.**

---

## 2. Decision Matrix & Architectural Invariants

### 2.1 Booking Mode Strategy: Dual-Mode with Safe Default
- **`request_to_confirm` (Default Operating Mode):**
  - Patient selects an approved department/clinic, doctor (or general specialty pool), and requested date/session.
  - The booking is inserted into PostgreSQL with status `pending_confirmation`.
  - The UI, confirmation screen, and patient communication truthfully display **"Request Received — Pending Hospital Confirmation"**. It is NEVER marked "Confirmed".
  - Reception/Call-Center staff review the pending request against the day's physical clinic roster, verify patient contact via callback, and confirm or propose another slot.
- **`instant_confirm` (Authoritative Inventory Mode):**
  - Activated strictly per clinic/service only when authorized hospital administration approves dedicated online slot allocations.
  - Claims capacity atomically inside a PostgreSQL transaction (`SELECT ... FOR UPDATE`).
  - Marked `confirmed` only upon transaction commit.

### 2.2 Concurrency & Atomic Capacity Model
- The browser is **never** the source of truth for availability.
- A discrete slot or pooled session capacity allocation is claimed using a single atomic PostgreSQL transaction:
  ```sql
  -- Atomic slot claim
  SELECT id, capacity, booked_count 
  FROM appointment_slots 
  WHERE id = $1 AND status = 'open' 
  FOR UPDATE;
  ```
- If `booked_count < capacity`, increment `booked_count`, create the appointment record, and insert the `appointment_events` audit trail.
- If `booked_count >= capacity`, immediately roll back and return a safe `409 Conflict` ("Slot no longer available; please choose another time").
- Check constraint on database: `CONSTRAINT check_capacity_not_exceeded CHECK (booked_count <= capacity)`.

### 2.3 Guest Access & Zero-Account Requirement
- No patient account or password creation is required.
- High-friction portals reduce healthcare access for low-literacy or elderly patients.
- Appointment management (status lookup, patient cancellation request) is authorized via a **high-entropy cryptographically secure token** (256-bit random hex string) generated at booking time.
- **Token Security:** Only the SHA-256 hash of the management token is stored in the database (`management_token_hash`). The plaintext token is returned only once to the client upon submission and included in verified communication channels.
- Responses containing appointment details enforce `Cache-Control: no-store` and `Referrer-Policy: strict-origin-when-cross-origin`.

### 2.4 Data Minimization & Privacy
- **Strictly Collected Fields:**
  - Patient Full Name
  - Contact Mobile Number (normalized to E.164 format, e.g. `+923001234567`)
  - Optional Email Address
  - Booked For indicator (`self` | `family_member`) and optional Guardian Name (for minors)
  - Preferred Language (`en` | `ur`)
- **Strictly Prohibited Fields in Phase 2:**
  - National Identity Number (CNIC / B-Form)
  - Medical Record Number (MRN)
  - Symptoms, diagnoses, medical history, or clinical notes
  - File/prescription/lab report uploads
- All phone numbers are redacted in routine server application logs.

### 2.5 Idempotency & Replay Prevention
- Every booking request requires a client-supplied or frontend-generated UUID `idempotencyKey`.
- A database-level unique constraint (`CONSTRAINT unique_idempotency_key UNIQUE (idempotency_key)`) prevents duplicate appointments upon rapid double-clicks or mobile network retries.
- Identical retries return the original appointment confirmation details without re-incrementing capacity.

### 2.6 Multi-Role Staff Authorization
Explicit appointment permission roles:
1. `super_admin`: Full infrastructure, audit, and administrative configuration.
2. `appointment_manager`: Schedule definition, session publication, exception management, and operational reporting.
3. `reception`: Phone and walk-in booking creation, patient check-in, confirmation of pending requests, marked no-shows, and cancellation.
4. `viewer`: Read-only operational view with patient contact information masked.

### 2.7 Transactional Outbox for Notifications
- Booking transactions must **never** make external HTTP requests (SMS/email/WhatsApp APIs) inside the database transaction boundary.
- A `notification_outbox` table records pending notifications atomically with the appointment state change.
- An asynchronous worker processes outbox records with exponential backoff and deduplication.
- Default pilot mode: Free-first in-memory/console dispatcher with reception call-sheet support; provider credentials configured via server environment variables without code modification.

### 2.8 Timezone & Calendar Truth
- The hospital's authoritative timezone is configured as `Asia/Karachi` (UTC+5).
- All timestamps in PostgreSQL are stored as `TIMESTAMPTZ`.
- Client display renders local Pakistani hospital time with full bilingual English and Urdu formatting.

---

## 3. Official Documentation References & Verification Dates

| Technology / Topic | Official Documentation Source | Date Verified | Applicability to Raazi CMS |
| :--- | :--- | :---: | :--- |
| **PostgreSQL Explicit Locking** | [postgresql.org/docs/17/explicit-locking.html](https://www.postgresql.org/docs/17/explicit-locking.html) | Oct 24, 2026 | Row-level locks (`FOR UPDATE`) for deterministic capacity serialization. |
| **PostgreSQL Transactions** | [postgresql.org/docs/17/transaction-iso.html](https://www.postgresql.org/docs/17/transaction-iso.html) | Oct 24, 2026 | Read Committed isolation with explicit row locks prevents serialization anomalies. |
| **OWASP API Security Top 10** | [owasp.org/www-project-api-security/](https://owasp.org/www-project-api-security/) | Oct 24, 2026 | BOLA/IDOR prevention, unrestricted resource consumption mitigations. |
| **OWASP Bot & Anti-Automation** | [cheatsheetseries.owasp.org/cheatsheets/Bot_Management_and_Anti-Automation_Cheat_Sheet.html](https://cheatsheetseries.owasp.org/cheatsheets/Bot_Management_and_Anti-Automation_Cheat_Sheet.html) | Oct 24, 2026 | Keyed per-IP and per-contact sliding window rate limiting. |
| **Next.js 15 Data Security** | [nextjs.org/docs/15/app/guides/data-security](https://nextjs.org/docs/15/app/guides/data-security) | Oct 24, 2026 | Server Actions treated as public untrusted entrypoints with server-side Zod validation. |
| **NHS Missed Appointments Guidance** | [england.nhs.uk/long-read/reducing-did-not-attends-dnas-in-outpatient-services/](https://www.england.nhs.uk/long-read/reducing-did-not-attends-dnas-in-outpatient-services/) | Oct 24, 2026 | Compassionate, non-punitive no-show tracking and accessible bilingual cancellation. |

---

## 4. Pending Client Decisions (Flagged as PENDING CLIENT APPROVAL)

The following items are structurally scaffolded with safe request-mode defaults, pending formal hospital stakeholder approval:
1. `APPOINTMENT_INSTANT_CONFIRM_CLINICS`: Default is `NONE` (all online bookings use `request_to_confirm`).
2. `APPOINTMENT_CANCELLATION_DEADLINE_HOURS`: Default is `2` hours before session start.
3. `APPOINTMENT_LATE_GRACE_PERIOD_MINUTES`: Default is `30` minutes before staff may flag a no-show.
4. `APPOINTMENT_MAX_ADVANCE_DAYS`: Default is `14` days booking horizon.
5. `APPOINTMENT_SAME_DAY_CUTOFF_HOURS`: Default is `3` hours prior to session start.
6. `SMS_GATEWAY_PROVIDER`: Default is `DISABLED` (manual reception callback sheet).
