# IncidentFlow — 3-Minute Demonstration Script

- **0–20 sec — Introduction & Problem Statement:**
  Introduce IncidentFlow as a full-stack MERN incident management platform built to give engineering teams centralized tracking, severity-based SLA deadlines, activity timelines, and operational analytics during service disruptions.
- **20–45 sec — Dashboard & Analytics:**
  Show the Dashboard KPI cards (Total Incidents, Critical Incidents, SLA Breaches, Resolution Rate), the 14-day Incident Trends `AreaChart`, and the Severity Distribution `BarChart`.
- **45–75 sec — Create a Critical Incident:**
  Navigate to **Report Incident**, enter a title, affected service (e.g. `payment-gateway`), select `Critical` (30-minute SLA), assign an engineer, and submit. Point out the auto-generated `INC-XXXX` ID and 30-minute SLA countdown.
- **75–105 sec — Assign & Investigate Incident:**
  On the Incident Details page, show engineer assignment (`PATCH /api/incidents/:id/assign`), transition status `Open → Acknowledged → Investigating`, and add an investigation note.
- **105–130 sec — Resolve Incident & Show Timeline:**
  Enter resolution notes and transition `Investigating → Resolved`. Show the complete chronological Activity Timeline and resolved timestamp.
- **130–150 sec — Updated Dashboard & SLA Metrics:**
  Return to the Dashboard and show the updated KPI counts, MTTR, and trends chart reflecting the newly resolved incident.
- **150–170 sec — Automated Tests & Architecture:**
  Show the modular `server/` + `client/` architecture and run `npm test` (`vitest run` — 15/15 passing) and `npm run build` (`vite build`).
- **170–180 sec — Code0 Usage & Conclusion:**
  Briefly highlight `docs/CODE0_USAGE.md` (5 structured AI-assisted activities) and summarize the project.
