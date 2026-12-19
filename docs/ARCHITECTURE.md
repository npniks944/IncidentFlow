# IncidentFlow Architecture

## Overview
IncidentFlow is a full-stack incident management platform built with the MERN stack (MongoDB, Express, React via Vite, Node.js).

## Directory Structure

```text
IncidentFlow/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Reusable React UI components
│       └── services/        # Frontend API service modules
├── server/                  # Express + Mongoose backend
│   ├── config/              # Database & environment configuration
│   ├── controllers/         # Request/response handlers
│   ├── middleware/          # Express middleware (error handling, etc.)
│   ├── models/              # Mongoose schemas (Incident, Engineer)
│   ├── routes/              # API route definitions
│   ├── services/            # Business logic & SLA calculations
│   ├── tests/               # Backend unit & integration tests
│   ├── utils/               # Helpers & database seed script
│   └── validators/          # Request payload validation schemas
└── docs/                    # Project documentation
```

## Database Collections
- **incidents**: Stores operational incidents with severity-based SLA deadlines, status lifecycle timestamps, resolution notes, activity timeline, and optimistic concurrency `versionNumber`.
- **engineers**: Stores engineering team members with department, role, and active status.
