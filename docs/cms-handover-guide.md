# 🏥 Alkhidmat Raazi Hospital Rawalpindi — CMS Handover & Operations Guide

> **Target Audience:** Hospital IT Directors, Medical Superintendents, Content Administrators, and Editorial Staff.  
> **Platform:** Next.js 15 + Payload CMS 3.90.2 enterprise publishing platform.  
> **Status:** Staging Verification Gate Approved (Gate 4 Hosted Cutover Staged Pending Infrastructure).  
> **Version:** 1.0.0-staging.gate-passed

---

## 1. System Overview & Architecture

Alkhidmat Raazi Hospital's web platform is powered by an integrated Headless Content Management System (Payload CMS 3) unified directly with the high-performance Next.js website.

### Key Architectural Standards:
1. **Dynamic Public Publishing:** Authorized hospital staff can update OPD schedules, doctor profiles, clinical services, department information, impact metrics, and news without modifying source code or initiating a deployment.
2. **On-Demand Cache Freshness:** Server components execute with dynamic data resolution and Payload hooks (`revalidateCollection`, `revalidateGlobal`) ensure published updates reflect across both English (`/`) and Urdu (`/ur/`) locales upon page refresh without Git commits or server restarts.
3. **Draft Privacy Firewall:** Unpublished drafts and unverified records are strictly private to authenticated staff and return `404 Not Found` to public visitors, external API callers, search results, and sitemaps.
4. **Authoritative Data Policy:** All consultant qualifications, designations, and OPD schedules reflect verified hospital administration rosters. Fabricated clinical facts, unapproved doctors, or estimated statistics are strictly prohibited.
5. **Resilient High Availability:** If the PostgreSQL database experiences a network timeout or connection disruption, the application gracefully degrades to verified static baseline datasets, ensuring critical patient orientation and emergency contact information remain accessible.

---

## 2. Accessing the Protected CMS Admin Portal (Secret Gateway)

To protect the administrative portal from automated crawlers, URL scanners, and brute-force bots, **direct navigation to `/admin` returns a standard `404 Not Found` response**. The administrative interface is shielded by a secret entry gateway.

### 2.1 Security Model Clarification
- **Route Concealment vs. Authentication:** The gateway cookie (`raazi_admin_gate_session=authorized`) controls **route visibility only** (converting the 404 into the Payload login form). Forging or obtaining the cookie **does NOT grant administrative access**. All administrative actions, API queries, and mutations strictly require valid Payload CMS JWT credentials (`payload-token`) issued after successful password authentication.
- **Process-Local Rate Limiter:** The gateway implements a rate limiter (5 requests per 5 minutes per IP). In the local staging environment, this is tracked in-memory. For multi-container or serverless production deployments, rate limiting operates per-instance unless connected to a distributed store (e.g., Upstash Redis).

### 2.2 Unlocking Access via Secret Gateway
1. Authorized hospital staff navigate to the gateway URL using the confidential administrative key:
   ```
   https://alkhidmat-raazi.vercel.app/portal-gateway?key=<ADMIN_ACCESS_SECRET>
   ```
   *(For local development/staging: `http://localhost:3000/portal-gateway?key=<ADMIN_ACCESS_SECRET>`)*
2. The middleware timing-safely validates the key, sets a secure HttpOnly session cookie (`raazi_admin_gate_session=authorized`, `SameSite=Lax`, `Max-Age=86400`), strips the key from the browser address bar, and safely redirects to `/admin`.
3. If an unauthorized visitor navigates directly to `/admin` or `/admin/login` without the key or session cookie, the portal responds with `404 Not Found`.

### 2.3 Locking the Gateway
To immediately terminate administrative route visibility on a shared workstation:
```
https://alkhidmat-raazi.vercel.app/portal-gateway?action=lock
```
This sets `Max-Age=0` on the gate session cookie and redirects to the public home page. Direct navigation to `/admin` immediately returns 404 again.

---

## 3. Administrator Bootstrap & Role Delegation

### 3.1 First Administrator Bootstrap (CLI)
To establish the initial Super Admin account without exposing public registration or transmitting plaintext credentials over chat or shell arguments:
```bash
npx tsx --env-file=.env.local scripts/manage-admin-users.ts bootstrap admin@alkhidmatraazi.com "<StrongPassword123!>" "Dr. IT Director"
```

### 3.2 Super Admin User Management CLI
Super Admins can manage staff accounts directly through secure CLI operations:

| Action | Command | Purpose |
|---|---|---|
| **Create New User** | `npx tsx --env-file=.env.local scripts/manage-admin-users.ts create <email> <password> <name> <role>` | Provision staff account with assigned role (`content_admin`, `editor`, `viewer`). |
| **Change Staff Role** | `npx tsx --env-file=.env.local scripts/manage-admin-users.ts set-role <email> <new_role>` | Promote or adjust staff permissions. |
| **Deactivate Staff** | `npx tsx --env-file=.env.local scripts/manage-admin-users.ts deactivate <email>` | Instantly revoke CMS access upon departure while preserving audit logs. |
| **Reactivate Staff** | `npx tsx --env-file=.env.local scripts/manage-admin-users.ts activate <email>` | Restore access for returning staff. |
| **Password Reset** | `npx tsx --env-file=.env.local scripts/manage-admin-users.ts reset-password <email> <new_password>` | Direct password reset without relying on external SMTP delivery. |
| **List All Staff** | `npx tsx --env-file=.env.local scripts/manage-admin-users.ts list` | Audit active staff members, roles, and status. |

---

## 4. User Roles & Permission Matrix

| Role | Access Level | Responsibilities |
|---|---|---|
| **Super Admin** | Full System Control | Manage administrator accounts, change site-wide settings, access audit logs, perform database backups. |
| **Content Admin** | Full Content Control | Publish and unpublish doctors, departments, clinical services, donation campaigns, and impact reports. |
| **Editor** | Draft & Edit | Create and edit doctor profiles, schedules, news articles, and FAQs. Submit records for hospital confirmation. |
| **Viewer** | Read-Only Audit | Review records and audit events without mutation permissions. |

---

## 5. St<NEON_DB_HOST> Publishing Guides

### 5.1 Managing Doctors & Consultants

1. Navigate to **Medical Staff → Doctors** in the CMS navigation bar.
2. To add a new consultant, click **Create New**.
3. Fill in **Core Identity**:
   - **Full Name**: Enter official PM&DC recognized name (e.g. `Prof. Dr. Muhammad Saqib Butt`).
   - **Slug**: Automatically generated (e.g. `muhammad-saqib-butt`).
   - **Active / Publicly Visible**: Keep **unchecked** until verified by hospital administration.
4. In the **Professional** tab:
   - Select primary **Specialty** from the verified list.
   - Enter verified degrees under **Qualifications** (e.g., `MBBS`, `FCPS`).
   - Enter **PMDC Registration Number** (if approved for public display).
5. In the **Departments & Location** tab:
   - Select the primary **Department** (e.g. `Orthopaedics & Trauma Surgery`).
   - Enter clinic room note (e.g. `OPD Block, Room 14`).
6. In the **OPD Schedule** tab:
   - Add clinic rows specifying available days (e.g., `Monday, Wednesday, Friday`) and clinic timings (e.g., `9:00 AM - 1:00 PM`).
   - Check **Schedule Verified** once confirmed against hospital roster.
7. Click **Save** (Draft) or **Publish** (Active).
   - Once published, `/doctors` and `/doctors/[slug]` display the profile immediately.
   - Unpublishing instantly conceals the profile (returning 404) and removes it from search and sitemaps.

### 5.2 Updating OPD Schedules During Eid / Holidays / Roster Shifts

1. Open the consultant's profile in **Doctors**.
2. Go to the **OPD Schedule** tab.
3. Update clinic rows or add temporary notes under **Appointment Information** (e.g., *"Clinic suspended during Eid holidays"*).
4. Click **Publish**. The public profile reflects the updated schedule upon page reload.

### 5.3 Updating Emergency Phone & Critical Banners

1. Navigate to **Settings → Site Settings** (Globals).
2. Under the **Emergency** tab:
   - **Emergency Phone Number**: Default `051 111 122 333`.
   - **Emergency Dialable**: `051111122333` (used for instant mobile dialer).
   - **Emergency Banner**: Toggle on/off for critical hospital alerts.
3. Click **Save**.

### 5.4 Publishing Impact Metrics & Annual Reports

1. Navigate to **Content → Impact Reports**.
2. Edit active report or create new one.
3. Add verified figures matching official annual hospital documentation.
4. Set **Active** and **Show on Homepage** to true.
5. Save and Publish.

---

## 6. Media & Asset Guidelines

- **Allowed Formats:** Modern, optimized web images: WebP, AVIF, JPEG, PNG, and PDF documents.
- **SVG Uploads Disabled:** SVG files are intentionally excluded from media uploads to prevent Cross-Site Scripting (XSS) vectors.
- **Doctor Photographs:**
  - Must be authentic photographs of the practitioner in clinical or professional attire.
  - Recommended minimum resolution: 800 × 1000 px.
  - Stock photography representing real healthcare staff is strictly prohibited.
- **Patient Privacy:** Never upload photographs or documents containing patient faces, names, CNIC, MR numbers, or diagnostic charts without explicit legal consent.

---

## 7. Database Migration, Content Import & Media Setup

### 7.1 Database Migration (PostgreSQL)
When configuring a new PostgreSQL database instance:
1. Configure `DATABASE_URI` in `.env.local` or hosting environment variables.
2. Run database migrations:
   ```bash
   npx payload migrate
   ```

### 7.2 Idempotent Content Import
To populate the database with the authoritative baseline dataset:
```bash
# Verify record reconciliation in dry-run mode (zero database changes):
npx tsx --env-file=.env.local scripts/import-content.ts --dry-run

# Execute live idempotent import:
npx tsx --env-file=.env.local scripts/import-content.ts
```

### 7.3 Media Storage Configuration (S3 / Cloudflare R2)
To ensure uploaded media survives serverless redeployments:
- Configure an S3-compatible storage bucket (e.g., Cloudflare R2):
  ```env
  S3_BUCKET=raazi-hospital-media
  S3_ENDPOINT=https://<account_id>.r2.cloudflarestorage.com
  S3_ACCESS_KEY_ID=<r2_access_key>
  S3_SECRET_ACCESS_KEY=<r2_secret_key>
  S3_REGION=auto
  ```
- If S3 variables are omitted, media defaults to local disk storage (`public/media`).

---

## 8. Automated Backup & Disaster Recovery

### 8.1 PostgreSQL Backup Procedure
To take a compressed, consistent snapshot of the staging or production database:
```bash
# Local D: Drive instance:
D:\pgsql\bin\pg_dump.exe -U postgres -h 127.0.0.1 -p 5432 -F c -b -f D:\pgsql\backups\raazi_backup_%date:~-4,4%%date:~-10,2%%date:~-7,2%.dump raazi_staging

# Hosted PostgreSQL (via connection URI):
pg_dump -d "$DATABASE_URI" -F c -b -f "raazi_backup_$(date +%Y%m%d_%H%M%S).dump"
```

### 8.2 Database Restoration Procedure
To restore a backup into a new or recovered database:
```bash
# 1. Create target recovery database:
D:\pgsql\bin\createdb.exe -U postgres -h 127.0.0.1 -p 5432 raazi_recovery

# 2. Restore schema and data from dump archive:
D:\pgsql\bin\pg_restore.exe -U postgres -h 127.0.0.1 -p 5432 -d raazi_recovery D:\pgsql\backups\raazi_backup.dump

# 3. Verify record integrity:
D:\pgsql\bin\psql.exe -U postgres -h 127.0.0.1 -p 5432 -d raazi_recovery -c "SELECT count(*) FROM doctors;"
```
*(Verified during Staging Gate: 159 doctors restored, 144 active, 15 draft)*.

### 8.3 Disaster Recovery Scenarios & Response

| Failure Event | Impact | Automatic Mitigation | Administrative Action |
|---|---|---|---|
| **Database Network Outage** | CMS Admin unreachable; live database queries fail. | Public site automatically falls back to built-in verified static datasets. Emergency numbers and clinic information remain accessible. | Check PostgreSQL service/cloud health; restore database from latest snapshot. |
| **Accidental Record Deletion** | Doctor or service removed from CMS. | Soft-delete / audit trail retained. Public routes return 404. | Restore document from backup or re-import baseline record via `import-content.ts`. |
| **Media Bucket Inaccessibility** | Newly uploaded photos return 404. | Layout displays clinical placeholder and designation text without layout distortion. | Verify S3/R2 credentials and bucket CORS settings. |
| **Media Bucket Inaccessibility** | Newly uploaded photos return 404. | Layout displays clinical placeholder and designation text without layout distortion. | Verify S3/R2 credentials and bucket CORS settings. |
| **Admin Gateway Lockout** | Admin forgot secret key. | Public pages unaffected. | Super Admin retrieves or rotates `ADMIN_ACCESS_SECRET` in hosting environment variables. |

---

## 9. Dynamic Doctor Schedule Management Guide

### 9.1 Core Operational Principles
1. **Zero Code Changes / Zero Redeployments**: Clinic schedules, doctor days, hours, rooms, and capacity limits are live operational data in PostgreSQL. Authorized staff make updates via the staff console; changes take effect immediately without Git commits, rebuilds, or server restarts.
2. **Zero Silent Moves**: Changing a clinic's hours or closing a session **NEVER** silently moves, reschedules, or reassigns an existing booked patient. Confirmed bookings that fall outside new hours automatically transition to an explicit `needs_rescheduling` status, generate an immutable audit log, dispatch an outbox notification, and create a front-desk telephone callback task.
3. **Clinical Approval Gate**: Only sessions and date overrides with `approval_status = 'APPROVED'` and `schedule_status = 'approved'` generate public bookable slots. Draft revisions produce zero slots.
4. **Immutable Version History**: Schedule revisions do not overwrite past data. Previous versions are marked `superseded` with their `effective_to` date closed. Historical appointments retain their original booking timestamps and revision references.
5. **Doctor Substitution Policy**: A doctor being unavailable is not authorization to substitute another practitioner. Any doctor substitution requires an explicit hospital administrative policy reference (`policy_authorization_ref`) and patient disclosure.

---

### 9.2 Accessing the Schedule Management Console
Authorized staff navigate to:
```
/[locale]/portal/appointments/schedule
```
*(e.g., `https://alkhidmat-raazi.org.pk/en/portal/appointments/schedule` or `/ur/portal/appointments/schedule`)*

Features available in the console:
- **Sessions & Revisions Roster**: List of all clinic templates, revision numbers, rooms, effective dates, and active date exceptions.
- **Affected Patients Follow-Up Queue**: Real-time list of all patients whose appointments require telephone rescheduling due to clinic changes.
- **Date Exceptions Manager**: View and manage one-off leaves, holidays, delays, and custom hour overrides.
- **Propose Revision Modal**: Form to revise start/end times, days of week, rooms, capacity, and effective dates, with mandatory Before/After Diff and Impact Preview.
- **Urgent Disruption Modal**: Fast 1-click action to pause bookings and flag patients for doctor lateness, sudden absence, or room unavailability.

---

### 9.3 5-Minute Staff Runbook: Doctor Calling in Sick Before Clinic Start

When a consultant calls reception or the medical director before clinic start (e.g., at 07:30 AM for an 08:30 AM clinic):

```
+---------------------------------------------------------------------------------+
|               DOCTOR SICKNESS EMERGENCY RUNBOOK (5 MINUTES)                    |
+---------------------------------------------------------------------------------+
| Step 1: Open Schedule Console                                                  |
|         Go to /[locale]/portal/appointments/schedule                           |
|                                                                                 |
| Step 2: Click "Urgent Session Disruption" Button                               |
|         - Select the affected Session / Consultant                             |
|         - Date: Today's date (defaults to current day)                          |
|         - Disruption Type: Select "Doctor Sickness / Emergency Absence"        |
|         - Reason: Enter factual clinical note (e.g. "Doctor reported acute ill")|
|                                                                                 |
| Step 3: Confirm and Apply Disruption                                            |
|         - Database immediately cancels all unbooked slots for that date         |
|         - Immediate 409 / unavailability returned across all public booking APIs|
|         - Outbox notification enqueued for every booked patient                 |
|         - Confirmed patients transition to 'needs_rescheduling'                 |
|                                                                                 |
| Step 4: Work the Affected Patients Callback Queue                              |
|         - Switch to the "Affected Patients Follow-Up" tab                      |
|         - Call each patient via phone dialer (phone numbers displayed)          |
|         - Options:                                                              |
|           a) Book on alternative date when consultant returns                   |
|           b) Cancel booking per patient request                                 |
|           c) Record unsuccessful call attempt (SLA: 3 attempts within 4 hours)  |
|                                                                                 |
| Step 5: Document Outcome in Audit Notes                                         |
|         - Every call attempt and patient preference is durably saved in notes   |
+---------------------------------------------------------------------------------+
```

---

## 10. Hospital Policy Determinations (Client Decisions Pending)

The following governance policies must remain explicitly defined and confirmed by Alkhidmat Raazi Hospital administration:

1. **Schedule Editor vs. Approver Roles**:
   - *Default*: Department head or clinic coordinator drafts revisions (`draft`); Medical Director or OPD Incharge approves (`super_admin` / `appointment_manager`).
   - *Client Pending*: Does the hospital permit immediate self-approval for emergency one-date closures by senior reception staff?
2. **Patient Notification Channel Priority**:
   - *Default*: Transactional SMS/WhatsApp sent immediately upon schedule change + mandatory telephone callback for confirmed visits.
   - *Client Pending*: Is automated SMS/WhatsApp sufficient if delivered, or must staff telephone 100% of disrupted patients?
3. **Follow-Up SLA**:
   - *Default*: First call attempt within 2 hours of disruption; resolution recorded within 24 hours.
   - *Client Pending*: Formal approval of escalation ladder when patient is unreachable after 3 attempts.
4. **Advance Notice Requirement**:
   - *Default*: Planned schedule revisions require minimum 7 days advance notice before `effective_from`.
   - *Client Pending*: Minimum notice threshold for planned consultant leave.
5. **Overbooking & Capacity Limits**:
   - *Default*: Strict capacity limits per slot; overbooking strictly prohibited.
   - *Client Pending*: Who may authorize capacity override exceptions during epidemic or seasonal surge?
6. **Practitioner Substitution Policy**:
   - *Default*: Zero automatic or silent substitution. Patients must be informed and explicitly consent to an alternate consultant.
   - *Client Pending*: Approved clinical rotation roster for cross-covering consultants.

