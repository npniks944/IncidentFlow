# Phase 2 Verification & Activity 3 Review

## Postman Verification Guide

Import [IncidentFlow.postman_collection.json](./IncidentFlow.postman_collection.json) into Postman and run the requests in order against `http://localhost:5000/api`:

1. **Successful incident creation**: `POST /api/incidents` returns `201`, sequential `INC-XXXX`, and computed `slaDeadline`.
2. **Invalid incident creation**: `POST /api/incidents` with empty `title` / invalid `severity` returns `400`.
3. **Invalid status transitions**: `PATCH /api/incidents/:id/status` attempting `Open -> Resolved` returns `400`.
4. **SLA deadlines**: `Critical` = 30m, `High` = 2h, `Medium` = 8h, `Low` = 24h from `createdAt`.
5. **Missing engineer IDs**: `PATCH /api/incidents/:id/assign` with non-existent ObjectId returns `400`.
6. **Simultaneous updates**: `PATCH /api/incidents/:id/status` with a stale `versionNumber` returns `409 Conflict`.
7. **Resolution without notes**: `PATCH /api/incidents/:id/status` to `Resolved` without `resolutionNotes` returns `400`.
8. **Dashboard calculations**: `GET /api/analytics/overview` and `GET /api/analytics/trends` reflect database totals, breaches, MTTR, and daily trends.

---

## Activity 3 — Business Logic & Edge Case Analysis

### 1. Invalid Incident Status Transitions
- **How to reproduce**: Send `PATCH /api/incidents/:id/status` with `{ "status": "Resolved", "versionNumber": 1 }` on an `Open` incident.
- **Fix implemented**: `isValidTransition` in `server/services/incidentService.js` enforces `Open -> Acknowledged -> Investigating -> Resolved` and throws `400` on skipped/backward transitions.
- **Test case**: `isValidTransition enforces Open -> Acknowledged -> Investigating -> Resolved` in `server/tests/services.test.js`.

### 2. SLA Deadline Calculations
- **How to reproduce**: Create an incident with `Critical` severity or update severity after creation.
- **Fix implemented**: `calculateSlaDeadline` in `server/utils/slaHelper.js` computes deadlines in minutes (`Critical: 30`, `High: 120`, `Medium: 480`, `Low: 1440`) relative to `createdAt`.
- **Test case**: `calculateSlaDeadline computes severity-based deadline (30m/2h/8h/24h)` in `server/tests/models.test.js`.

### 3. Incidents Resolved After Their Deadlines
- **How to reproduce**: Resolve an incident where `resolvedAt > slaDeadline`.
- **Fix implemented**: `computeAnalyticsFromIncidents` and `computeDailyTrends` count both active overdue incidents and incidents resolved after `slaDeadline` as SLA breaches, while excluding them from `slaMetResolved`.
- **Test case**: `computeDailyTrends aggregates created, resolved, and breached counts per day` in `server/tests/services.test.js`.

### 4. Simultaneous Updates by Multiple Engineers
- **How to reproduce**: Two clients read `versionNumber: 1`, Client A saves (`versionNumber` becomes `2`), then Client B sends `PATCH` with `versionNumber: 1`.
- **Fix implemented**: `validateUpdateIncident` / `validateStatusUpdate` / `validateAssignEngineer` require `versionNumber`, and `findOneAndUpdate` filters by `{ _id, versionNumber: payload.versionNumber, deleted: { $ne: true } }`, returning `409 Conflict` on mismatch.
- **Test case**: `validateUpdateIncident rejects missing versionNumber and invalid severity/status` in `server/tests/services.test.js`.

### 5. Missing or Invalid Engineer References
- **How to reproduce**: Send `POST /api/incidents` or `PATCH /api/incidents/:id/assign` with a non-existent, inactive, or soft-deleted engineer ID.
- **Fix implemented**: Service queries `Engineer.findOne({ _id, deleted: { $ne: true }, activeStatus: true })` and throws `400` if not found.
- **Test case**: `validateStatusUpdate and validateAssignEngineer enforce required fields` in `server/tests/services.test.js`.

### 6. Incorrect MTTR Calculations
- **How to reproduce**: Include open incidents (where `resolvedAt` is `null`) alongside resolved incidents in analytics.
- **Fix implemented**: `computeAnalyticsFromIncidents` only averages `(resolvedAt - createdAt)` across incidents that have both timestamps (`resolveCount > 0`), preventing `null` timestamps from skewing MTTR to `0` or negative values.
- **Test case**: `computeAnalyticsFromIncidents calculates SLA, Critical count, Resolution %, and MTTR` in `server/tests/services.test.js`.
