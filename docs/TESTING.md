# Testing Strategy & Results

## Framework

- **Vitest** (`vitest run`) for unit and integration test execution
- **Supertest** for HTTP endpoint integration testing against Express (`server/app.js`)

## Test Coverage

1. **Model & SLA Unit Tests (`server/tests/models.test.js`)** — 4 tests
   - Validates `Engineer` and `Incident` required fields, defaults, `INC-XXXX` format, and timeline action enums.
   - Verifies severity-based SLA calculation (`Critical`: 30m, `High`: 2h, `Medium`: 8h, `Low`: 24h).
2. **Validators & Business Logic (`server/tests/services.test.js`)** — 8 tests
   - Request validation (`validateCreateIncident`, `validateUpdateIncident`, `validateStatusUpdate`, `validateAssignEngineer`, `validateCreateEngineer`).
   - Strict lifecycle enforcement (`Open → Acknowledged → Investigating → Resolved`).
   - Analytics aggregation (`totalIncidents`, `activeIncidents`, `criticalIncidents`, `slaBreaches`, `resolutionPercentage`, `mttrMinutes`, daily trends).
   - Resolution notes requirement when transitioning to `Resolved`.
3. **API Integration Tests (`server/tests/integration.test.js`)** — 3 tests
   - `GET /api/health`
   - Invalid incident rejection (`400`)
   - End-to-end lifecycle: create (`201`), retrieve (`200`), assign engineer (`200`), reject invalid transition (`400`), reject stale `versionNumber` (`409`), resolve without notes (`400`), resolve with notes (`200`), and verify `/api/analytics/overview`.

## Latest Recorded Run

- **Command:** `cd server && npm test`
- **Result:** 3 test files passed, **15/15 tests passed** (0 failed).
- **Frontend Build:** `cd client && npm run build` succeeded (2,933 modules transformed).
