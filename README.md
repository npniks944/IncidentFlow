# IncidentFlow

IncidentFlow is a full-stack incident management platform designed to help engineering teams report, prioritize, investigate, and resolve operational incidents. It provides centralized incident tracking, severity-based resolution deadlines, activity timelines, and operational analytics to improve visibility and accountability during service disruptions.

## Tech Stack

- **Frontend:** React (Vite)
- **Backend:** Node.js, Express
- **Database:** MongoDB, Mongoose

## Project Structure

- `client/` — React + Vite frontend (`src/components`, `src/services`)
- `server/` — Express backend (`config`, `models`, `controllers`, `routes`, `services`, `middleware`, `validators`, `utils`, `tests`)
- `docs/` — Architecture and project documentation

## Getting Started

### 1. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and update `MONGODB_URI` with your MongoDB Atlas or local MongoDB Community Server connection string:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/incidentflow
CLIENT_URL=http://localhost:5173
```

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

This populates 5 engineers and 20 realistic incidents.

### 4. Run Development Servers

```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```
