# IncidentFlow

IncidentFlow is a full-stack incident management platform designed to help engineering teams report, prioritize, investigate, and resolve operational incidents. It provides centralized incident tracking, severity-based SLA deadlines, chronological activity timelines, optimistic concurrency control, and operational analytics.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, Lucide React, Recharts, Axios
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB (Atlas or Community Server)
- **Testing:** Vitest, Supertest

## Project Structure

```text
IncidentFlow/
├── client/                  # React + Vite + Tailwind frontend
│   └── src/
│       ├── components/      # Reusable UI components (IncidentTable, Badges, SlaTimer, etc.)
│       ├── pages/           # Dashboard, Incidents, CreateIncident, IncidentDetails
│       └── services/        # Axios API client
├── server/                  # Express + Mongoose backend
│   ├── config/              # MongoDB connection
│   ├── controllers/         # HTTP request handlers
│   ├── middleware/          # Centralized error handling
│   ├── models/              # Incident, Engineer, Counter schemas
│   ├── routes/              # REST API routes
│   ├── services/            # Business logic, SLA & analytics calculations
│   ├── tests/               # Vitest unit & Supertest integration tests
│   ├── utils/               # SLA helper & seed script
│   └── validators/          # Request payload validation
└── docs/                    # API, Testing, Architecture, Postman & Code0 docs
```

## Getting Started

### 1. Configure Environment Variables

Copy `.env.example` files and set your MongoDB URI:
- `server/.env.example` → `server/.env`
- `client/.env.example` → `client/.env`

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Seed the Database

```bash
cd server
npm run seed
```

Populates **5 engineers** and **20 realistic incidents**.

### 4. Run Locally

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server && npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client && npm run dev
```

### 5. Run Tests & Production Build

```bash
# Backend unit & integration tests (Vitest + Supertest)
cd server && npm test

# Frontend production build
cd client && npm run build
```

## Documentation Index

- [API Documentation](./docs/API.md)
- [Architecture Overview](./docs/ARCHITECTURE.md)
- [Testing Strategy & Results](./docs/TESTING.md)
- [Code0 Usage Log](./docs/CODE0_USAGE.md)
- [3-Minute Demo Script](./docs/DEMO_SCRIPT.md)
- [Postman Collection](./docs/IncidentFlow.postman_collection.json)

## Known Limitations

- **Authentication & RBAC:** Designed for internal team demonstrations without JWT/OAuth login; `performedBy` is passed by the client.
- **Search Matching:** `GET /api/incidents?search=` uses regex matching; special regex characters are not escaped.
- **Timeline Retention:** Embedded `activityTimeline` is capped at the most recent 100 entries per incident to keep BSON documents compact.
- **Bundle Chunk Size:** Recharts is bundled into the main frontend chunk (`~799 kB` minified) without route-level code splitting.
