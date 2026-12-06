# RAAZI HOSPITAL RAWALPINDI — PERSISTENT AGENT INVARIANTS & SYSTEM MAP

> **CANONICAL PROJECT SPECIFICATION — VERSION: 2026-10-02**
> Scope: Phase 1 Public Digital Platform / Website
> Future Phases: Phase 2 Appointment Engine, Phase 3 Admin/Dashboard

---

## 1. High-Priority Invariants (Non-Negotiable)

1. **Repository Context Over Chat Memory**: The repository context files and checklist are the persistent source of truth. Never rely on previous chat memory.
2. **Phase 1 Boundary Firewall**: Phase 1 is the public-facing patient orientation and discovery platform. Do not build or fake an appointment engine, patient portal, LIS/HMIS replacement, or payment gateway.
3. **No Fabricated Data**: Never invent doctor names, qualifications, timings, room numbers, prices, or clinical facts. Missing data must be explicitly marked: `NOT PROVIDED`, `PENDING VERIFICATION`, `PENDING CLIENT APPROVAL`, or `EXTERNAL SYSTEM`.
4. **Design System Protection**: The established modern Raazi visual system (clinical navy `#0B4F9E`, emergency crimson `#C8102E`, obsidian charcoal `#121215`, dark borders `#27272A`) governs all pages. Legacy UI guidelines do NOT override this visual architecture.
5. **Patient Privacy & Healthcare Safety**: Never expose patient faces, names, MR numbers, phone numbers, CNIC, or medical charts from client media.
6. **Authoritative Data Staging**: Doctor and service authoritative databases will arrive later. Media and architecture are prepared in staging, but unverified doctor profiles must never be published prematurely.
7. **External System Rules**:
   - **Lab Reports**: Points to official legacy portal `https://alkhidmatraazi.com/rawalpindi/lab-report/` in a new tab.
   - **Donation Flow**: Points to official Alkhidmat Foundation gateway with Shariah-compliant Zakat tracking.
   - **Emergency CTA**: Instant phone dialer `tel:051111122333` and Google Maps navigation.

---

## 2. Persistent Document Map

Before starting any major task, inspect these persistent canonical documents:

- **Canonical Project Context**: [`docs/RAAZI_PROJECT_CONTEXT.md`](file:///d:/raazi/raazi-platform/docs/RAAZI_PROJECT_CONTEXT.md)
- **Master Execution Checklist**: [`docs/RAAZI_AGENT_MASTER_CHECKLIST.md`](file:///d:/raazi/raazi-platform/docs/RAAZI_AGENT_MASTER_CHECKLIST.md)
- **Rules Library**:
  - [`01-raazi-product.md`](file:///.agents/rules/01-raazi-product.md) — Product scope, phases, and boundaries
  - [`02-raazi-design.md`](file:///.agents/rules/02-raazi-design.md) — Visual tokens, Dark Mode, typography, and motion rules
  - [`03-raazi-content-verification.md`](file:///.agents/rules/03-raazi-content-verification.md) — Truth hierarchy and verification statuses
  - [`04-raazi-media-performance.md`](file:///.agents/rules/04-raazi-media-performance.md) — Asset ingestion, optimization, and privacy screening
  - [`05-raazi-healthcare-safety.md`](file:///.agents/rules/05-raazi-healthcare-safety.md) — Patient safety, emergency clarity, disclaimer standards
  - [`06-raazi-release-qa.md`](file:///.agents/rules/06-raazi-release-qa.md) — Testing matrix and release gating

---

## 3. Required Content Status Model

Every piece of hospital content must track one of these explicit statuses:
`source_only` · `pending_verification` · `pending_client_approval` · `verified` · `published` · `deprecated` · `rejected`

See [`docs/content/content-verification-register.md`](file:///d:/raazi/raazi-platform/docs/content/content-verification-register.md) for live records.
