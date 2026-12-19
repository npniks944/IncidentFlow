# IncidentFlow REST API Documentation

Base URL: `http://localhost:5000/api`

## Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Server and MongoDB connection health |
| `POST` | `/incidents` | Create a new incident (auto-generates `INC-XXXX` & SLA deadline) |
| `GET` | `/incidents` | List incidents with search, filtering, sorting, and pagination |
| `GET` | `/incidents/:id` | Retrieve incident details by Mongo `_id` or `INC-XXXX` |
| `PATCH` | `/incidents/:id` | Edit incident fields (requires `versionNumber` for OCC) |
| `PATCH` | `/incidents/:id/status` | Transition status (`Open → Acknowledged → Investigating → Resolved`) |
| `PATCH` | `/incidents/:id/assign` | Assign or unassign an active engineer |
| `POST` | `/incidents/:id/notes` | Append an investigation note to `activityTimeline` |
| `GET` | `/engineers` | List engineers with active incident counts |
| `GET` | `/analytics/overview` | Dashboard KPI metrics and severity distribution |
| `GET` | `/analytics/trends` | Daily created, resolved, and breached incident trends |

## SLA Deadlines by Severity

- `Critical`: 30 minutes
- `High`: 2 hours
- `Medium`: 8 hours
- `Low`: 24 hours

## Optimistic Concurrency Control (OCC)

All `PATCH /api/incidents/:id*` endpoints require `versionNumber`. If the document was modified by another user since it was read, the API returns `409 Conflict`.
