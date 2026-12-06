# Alkhidmat Raazi Hospital Rawalpindi — Phase 2 Appointment System
## Pilot Clinic Session Doctor Snapshot Discrepancy & Reconciliation Report

**Audit Date:** October 25, 2026  
**Status:** RECONCILED / PENDING MEDICAL DIRECTOR DESIGNATION  
**Clinical Approval Invariant:** `approved_at = null`, `approval_status = 'PENDING CLIENT APPROVAL'`  
**Master Roaster Reference:** `src/lib/data/doctors.ts` (154 Active Consultants, Client Board corroborated)

---

## 1. Executive Summary

During the Phase 2 Appointment System development and test harness construction, three pilot clinic sessions were provisioned to test schedule exceptions, capacity constraints, slot booking, and outbox messaging.

This forensic audit reconciles:
1. The static snapshot values currently stored in the `clinic_sessions` database table.
2. The mock demonstration names previously referenced in early test harnesses.
3. The authoritative client roster of 154 consultants verified from *'data sheet 1.1'* and the Client Board.

**CRITICAL FINDING:** The three pilot sessions currently in `clinic_sessions` have **`doctor_id = null`** and contain synthetic placeholder names that **do not correspond to any active clinicians in the authoritative hospital database**. Pursuant to Rule 3 (*"No Fabricated Data"*) and clinical governance requirements, these sessions must remain in `PENDING CLIENT APPROVAL` with public booking locked until the Medical Director formally assigns active clinicians from the authoritative roster.

---

## 2. Session Snapshot vs Authoritative Roster Discrepancy Matrix

| Session Code | Database `doctor_id` | Current Database Snapshot (`doctor_name_snapshot`) | Authoritative Roster Status (`src/lib/data/doctors.ts`) | Authoritative Roster Matches in Department |
|:---|:---:|:---|:---|:---|
| **`PILOT-CARDIO-01`** | `null` | `"Dr. Tahir Naveed (Consultant Cardiologist)"` | **DISCREPANCY (NOT IN ROSTER)**<br>No doctor named *"Tahir Naveed"* exists in the 154-consultant master dataset. | • `doc-ghulam-abbas`: **Dr Ghulam Abbas** (Mon, Wed, Fri 5pm–9pm)<br>• `doc-muhammad-abdul-wahab`: **Asso Prof Dr Muhammad Abdul Wahab** (Mon–Sat 2pm–4pm)<br>• `doc-m-afzal-abbasi`: **Dr Muhammad Afzal Abbasi** (Mon–Fri 9am–12pm)<br>• `doc-m-waleed-hassan`: **Dr Muhammad Waleed Hassan** (Sat–Sun 10:30am–1pm)<br>• `doc-naima-shehzadi-qazi`: **Dr Naima Shehzadi Qazi** (Mon–Fri 11am–2pm)<br>• `doc-rizwan-ahmed`: **Dr Rizwan Ahmed** (Mon–Sat 3pm–6pm) |
| **`PILOT-PEDIA-01`** | `null` | `"Dr. Sumaira Farooq (Consultant Pediatrician)"` | **DISCREPANCY (NOT IN ROSTER)**<br>No doctor named *"Sumaira Farooq"* exists in the 154-consultant master dataset. | • `doc-dr-naveed-butt`: **Dr Naveed Butt** (Mon–Fri 9am–1:30pm)<br>• `doc-arooba-idris`: **Dr Arooba Idris** (Mon–Sat 5pm–7pm)<br>• `doc-beenish-jabeen`: **Dr Beenish Jabeen** (Mon–Sat 3pm–5pm)<br>• `doc-bilal-ahmed`: **Dr Bilal Ahmed** (Mon–Sat 5pm–8:30pm)<br>• `doc-madeeha-saleem`: **Dr Madeeha Saleem** (Mon–Sat 9:30am–1pm)<br>• `doc-mubarak-khan`: **Dr Mubarak Khan** (Sun 1:30pm–6:30pm)<br>• `doc-muhammad-amir-ali-khan`: **Dr Muhammad Amir Ali Khan** (Mon–Sat 9:30am–12:45pm)<br>• `doc-qurat-ul-ain-peads`: **Dr Qurat Ul Ain** (Mon–Sat 1:30pm–4:30pm)<br>• `doc-said-ali-shah`: **Dr Said Ali Shah** (Mon–Sat 7pm–10pm) |
| **`PILOT-GYNAE-01`** | `null` | `"Dr. Farzana Kausar (Consultant Gynecologist)"` | **DISCREPANCY (NOT IN ROSTER)**<br>No doctor named *"Farzana Kausar"* exists in the 154-consultant master dataset. | • `doc-dr-raffia-shahid`: **Dr Raffia Shahid** (Mon–Fri 11am–1pm)<br>• `doc-aisha-hassan`: **Dr Aisha Hassan** (Mon–Thu & Sat 9am–1pm)<br>• `doc-amara-arooj`: **Dr Amara Arooj** (Mon–Sat 6pm–8pm)<br>• `doc-farah-deeba`: **Dr Farah Deeba** (Mon, Tue, Thu, Sat 6pm–8pm)<br>• `doc-hina-gul`: **Dr Hina Gul** (Tue, Thu, Sat 5pm–7pm)<br>• `doc-javaria-gulzar`: **Dr Javaria Gulzar** (Wed–Fri 6pm–8pm)<br>• `doc-naila-haseeb`: **Dr Naila Haseeb** (Mon, Wed, Thu, Sat 9am–1pm)<br>• `doc-nighat-naheed`: **Dr Nighat Naheed** (Mon, Wed, Fri 5pm–7pm)<br>• `doc-saba-ahtesham`: **Dr Saba Ahtesham** (Tue–Sat 9am–1pm)<br>• `doc-saira-lateef-mufti`: **Dr Saira Lateef Mufti** (Mon–Sat 4pm–6pm)<br>• `doc-shahida-farrakh`: **Dr Shahida Farrakh** (Mon–Sat 3pm–5pm)<br>• `doc-shazia-tabassum`: **Dr Shazia Tabassum** (Mon, Tue, Thu, Fri 9am–1pm)<br>• `doc-shifa-ghazanfar`: **Dr Shifa Ghazanfar** (Mon–Sat 4pm–7pm)<br>• `doc-sobia-luqman`: **Dr Sobia Luqman** (Mon–Sat 2pm–5pm)<br>• `doc-tahira-khalid`: **Dr Tahira Khalid** (Mon–Wed, Fri–Sat 6pm–8pm)<br>• `doc-dr-zarqa-riaz`: **Dr Zarqa Riaz** (Mon–Fri 8am–2pm) |

---

## 3. Previously Reported Mock Fixture Values

In addition to the database snapshots, early unit test scripts (`test-phase2-security-hardening.ts`) contained mock fallback expressions:
- `slot.doctor_name_snapshot || 'Dr. Test Consultant'`
- `slot.department_name_snapshot || 'Clinical OPD'`
- `slot.facility_name_snapshot || 'Raazi Hospital Rawalpindi'`

**Status:** These mock fallback strings have been eliminated from the verified release candidate. All active harnesses require valid foreign keys and real database records.

---

## 4. Operational Reconciliation Protocol & Next Steps

Pursuant to the **Anti-Fabrication Invariant**, the technical team will **NOT** arbitrarily pick a replacement doctor or alter the session records without clinical authorization.

### Required Actions Before Pilot Activation:
1. **Medical Board Designation Form:**
   Hospital administration must provide a formal signed memorandum designating which specific attending physicians will participate in the Phase 2 Reception & Patient Pilot.
2. **Database Update SQL (Staged for Release Operation):**
   Once written approval is recorded, the database administrator will execute a targeted relational update linking the session to the doctor's primary key:
   ```sql
   -- EXAMPLE: Once Dr. Muhammad Afzal Abbasi is approved for Cardiology Pilot:
   UPDATE clinic_sessions 
   SET 
     doctor_id = (SELECT id FROM doctors WHERE slug = 'm-afzal-abbasi'),
     doctor_name_snapshot = 'Dr Muhammad Afzal Abbasi',
     approval_status = 'APPROVED',
     approved_at = NOW(),
     updated_at = NOW()
   WHERE session_code = 'PILOT-CARDIO-01';
   ```
3. **Current Invariant Status:**
   Until the Medical Director's signed memorandum is received, all three sessions will remain in **`approval_status = 'PENDING CLIENT APPROVAL'`** with **`approved_at = null`**.
