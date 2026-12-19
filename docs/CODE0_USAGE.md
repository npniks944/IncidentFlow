# Code0 Usage Documentation

## Five Structured AI-Assisted Activities

1. **Activity 1 — Phase 1 Architecture & Database Design**
   - Designed the MERN directory layout (`models`, `controllers`, `routes`, `services`, `middleware`, `validators`, `utils`, `tests`, `docs`) and Mongoose schemas for `Incident` and `Engineer` with a 20-incident / 5-engineer seed script.
2. **Activity 2 — Schema, Indexing & Concurrency Review**
   - Audited `Incident` and `Engineer` schemas for missing bounds, partial unique indexes for soft-deletes, atomic `Counter`-based `INC-XXXX` generation, and `findOneAndUpdate` optimistic concurrency control (`versionNumber`).
3. **Activity 3 — Business Logic & Edge Case Debugging**
   - Verified and fixed edge cases for invalid status transitions (`Open → Acknowledged → Investigating → Resolved`), SLA deadline calculations (`30m/2h/8h/24h`), resolution-without-notes rejection, inactive engineer checks, and MTTR calculation accuracy.
4. **Activity 4 — Reusable Frontend & `IncidentTable` Architecture**
   - Built the Tailwind CSS + Recharts + Lucide + Axios SaaS dashboard (`DashboardPage`, `IncidentsPage`, `CreateIncidentPage`, `IncidentDetailsPage`) and reusable `IncidentTable` with debounced search, `AbortController` cancellation, and server-side pagination.
5. **Activity 5 — Pre-Submission Code Review & Automated Testing**
   - Extracted `server/app.js` for isolated Supertest integration testing, migrated tests to Vitest, and verified all 15 unit and integration tests alongside the production Vite build.
