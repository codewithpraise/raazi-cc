# ADR 002: Dynamic Doctor Schedule Management Architecture & Invariants

**Status:** APPROVED & VERIFIED AGAINST NEON POSTGRESQL  
**Date:** October 25, 2026  
**Auditor / Architect:** Principal Software Engineer, Security Architect & Operations Lead  
**Scope:** Alkhidmat Raazi Hospital Rawalpindi — Phase 2 Dynamic Doctor Schedule Management Addendum  
**Reference Test Suite:** `scripts/test-phase2-dynamic-schedule.ts` (35 / 35 Passed)

---

## 1. Context & Operational Motivation

Doctors' clinic days, hours, and room assignments frequently shift due to emergency surgeries, academic rounds, institutional duties, and sick leave. Previously, clinic sessions were defined as recurring template records that required manual slot generation or redeployment.

The hospital required an operational addendum that allows authorized staff to:
1. Revise recurring doctor clinic schedules with a defined future effective date.
2. Record date-specific exceptions (closures, holidays, modified hours, room changes, delayed starts).
3. Handle same-day urgent disruptions (e.g. doctor calling in sick) with zero silent cancellations or reassignments.
4. Provide a dedicated callback queue for reception staff to telephone affected patients and agree upon alternatives.
5. Reflect schedule changes immediately across public availability APIs without code changes or server restarts.

---

## 2. Core Architectural Invariants

### 2.1 Schedule Is Operational Data, Not Code
All clinic schedules, effective horizons, slot templates, and date exceptions live solely in PostgreSQL. Modifying a schedule requires only authorized staff credentials via the Staff Portal UI (`/[locale]/portal/appointments/schedule`) or authenticated REST APIs. Zero deployments, zero git commits, zero downtime.

### 2.2 Zero Silent Moves Policy
No schedule modification, whether recurring revision, room change, delayed start, or total clinic cancellation, may silently cancel, reassign, or alter the time of a confirmed or pending patient booking.
- Any booking impacted by an approved closure or schedule reduction is transitioned to `needs_rescheduling`.
- It enters the **Affected Patients Priority Callback Queue** with status `followup_status = 'pending'`.
- The patient receives an automated schedule disruption advisory notice via the transactional outbox (`schedule_disruption_notice`).
- Reception staff must contact the patient by telephone to agree upon an alternative slot or record an agreed cancellation.

### 2.3 Strict Precedence Model
When generating slots or evaluating public availability, date-specific exceptions strictly override recurring session templates:
$$\text{Effective Session on Date } D = 
\begin{cases} 
\text{NULL (Closed)}, & \text{if exception is closure/holiday/doctor\_absent} \\
\text{Modified Parameters}, & \text{if exception is modified\_hours/delayed\_start} \\
\text{Recurring Template}, & \text{if no approved exception exists}
\end{cases}$$

Unapproved draft revisions or pending exceptions have zero effect on slot availability.

### 2.4 Immutable Historical Record
Past appointment records, completed consultations, and superseded session templates are never overwritten or deleted.
- Modifying a recurring session splits the timeline:
  - Existing session is capped with `valid_until = effective_date - 1 day` and marked `superseded`.
  - A new session row is created with `valid_from = effective_date`, `version = version + 1`, and `parent_session_id = previous_id`.
- Historical appointments retain their original `doctor_name_snapshot`, `department_name_snapshot`, `session_id`, and slot times.

### 2.5 Strict State Separation
State boundaries are enforced at the database level:
$$\text{Draft Revision} \neq \text{Approved Revision} \neq \text{Generated Slot} \neq \text{Booking Request} \neq \text{Confirmed Appointment}$$
Public availability queries (`/api/appointments/availability`) only expose slots that are:
1. Attached to an active session with `approval_status = 'APPROVED'` and `schedule_status = 'approved'`.
2. Valid for the requested date (`slot_date >= valid_from` and `slot_date <= valid_until`).
3. Free from active blocking exceptions on that date.
4. Not expired (`start_time > NOW() + lead_time`).

### 2.6 Doctor Substitution Governance Gate
Silent substitution of doctors is strictly forbidden by medical ethics and hospital governance.
- If a replacement doctor is assigned to a clinic session, the exception creation payload **MUST** supply an explicit administrative authorization reference (`policy_authorization_ref`, e.g. `MS-SUB-2026-10-884`).
- Any attempt to substitute without this reference is rejected with HTTP `422 Unprocessable Entity`.
- The substitute doctor's name, qualifications, and the administrative reference are permanently recorded in the audit log and disclosed transparently to patients.

### 2.7 Concurrency & Row-Level Serialization
To eliminate race conditions between concurrent patient bookings and administrative schedule edits:
- Schedule changes acquire an explicit row-level lock (`SELECT ... FOR UPDATE`) on the targeted session and its slots for that date.
- Concurrent booking transactions attempting to claim a slot that is being blocked or cancelled wait on the row lock and receive HTTP `409 Conflict` or `410 Gone` once the closure commits.

---

## 3. Database Schema Evolution

| Table | Modification / Constraint | Purpose |
| :--- | :--- | :--- |
| `clinic_sessions` | `version INT DEFAULT 1`, `parent_session_id INT`, `valid_from DATE`, `valid_until DATE`, `schedule_status VARCHAR(20)` | Immutable versioning and timeline splitting for recurring schedule revisions. |
| `session_exceptions` | `uq_session_exceptions_date` (session_id, exception_date) | Enforces one active exception per session-date and enables clean upsert behavior. |
| `session_exceptions` | Extended check constraint for `exception_type`: `closure`, `holiday`, `delayed_start`, `capacity_override`, `extra_session`, `modified_hours`, `doctor_absent`, `session_cancelled`, `room_unavailable`, `substitute_doctor` | Expresses clinical disruption taxonomy accurately. |
| `appointments` | `followup_status VARCHAR(20)`, `followup_notes TEXT`, `rescheduled_from_id UUID`, `rescheduled_to_id UUID` | Tracks patient callback lifecycle for disrupted clinics. |
| `appointment_audit_events` | `before_state JSONB`, `after_state JSONB`, `actor_role VARCHAR(50)`, `ip_address VARCHAR(45)` | Tamper-evident audit logging without recording sensitive patient tokens. |

---

## 4. Verification Evidence

The entire dynamic doctor schedule management architecture was tested and verified against the live hosted Neon PostgreSQL database (`<NEON_DB_HOST>`) using the automated suite:
- **Suite Command:** `npx tsx scripts/test-phase2-dynamic-schedule.ts`
- **Result:** **35 / 35 TESTS PASSED (100%)**
- **Scenarios Verified:**
  1. Future recurring schedule revision effective next week.
  2. One-date closure overriding recurring template without altering other dates.
  3. One-date modified session changing only that specific date.
  4. Unapproved revisions/exceptions creating zero public slots.
  5. Schedule modification with zero affected bookings updating public inventory instantly.
  6. Schedule modification conflicting with confirmed bookings creating `needs_rescheduling` queue.
  7. In-flight booking racing against same-day closure serialization.
  8. Booking racing against capacity reduction maintaining capacity invariants.
  9. Overlapping doctor/room session rejection.
  10. Idempotent booking horizon slot regeneration.
  11. Historical appointment immutability.
  12. Pending vs confirmed disruption resolution separation.
  13. Transactional notification outbox deduplication and dead-letter queue.
  14. Urgent closure immediate public inventory removal.
  15. Role-based access control authorization gates.
  16. Bilingual metadata consistency.
  17. Optimistic concurrency conflict detection.
  18. Audit log completeness and token redaction.
