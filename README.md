# Hostel Allotment System

This repository contains a simple Hostel Allotment application split into two parts:

- `hostelserver/` — Node.js + Express backend (MongoDB via Mongoose)
- `hostelsystem/` — React frontend (Create React App)

This README explains how to set up and run both parts in development, the important environment variables, useful scripts, and a concise API reference to interact with the server.

Table of contents
- Quick start
- Backend: setup & scripts
- Frontend: setup & scripts
- Environment variables
- API overview (common endpoints)
- Common workflows (student / admin)
- Developer tips & next steps

---

## Quick start (development)

1. Start MongoDB (local or remote). For local development, ensure `mongod` is running.
2. Configure backend environment variables (see the Environment section).
3. Start the backend server:

```powershell
cd hostelserver
npm install
npm run dev    # or `npm run start`
```

Default server URL: http://localhost:5000

4. Start the frontend (optional):

```powershell
cd hostelsystem
npm install
npm start
```

CRA dev server default: http://localhost:3000

Notes: either set a proxy in `hostelsystem/package.json` or set `REACT_APP_API_BASE_URL` to the backend base URL so frontend fetches target the backend correctly.

---

## Backend — setup & important files

Top-level files and purpose:

- `src/index.js` — server bootstrap (starts HTTP server)
- `src/app.js` — Express app, middleware, and router mounting
- `src/config/db.js` — MongoDB connection helper
- `src/controllers/` — business logic for auth, hostels, rooms, students, admin
- `src/routes/` — route files mounting controller handlers
- `src/models/` — Mongoose schemas/models
- `src/middlewares/` — `authMiddleware`, `roleMiddleware`, etc.
- `scripts/seedAdmin.js` — helper script to create an admin account

Useful npm scripts (from `hostelserver/package.json`):

- `npm run start` — start server with node
- `npm run dev` — start server with nodemon (dev)
- `npm run seed-admin` — run seedAdmin.js to create admin user

Seed admin example:

```powershell
cd hostelserver
node scripts/seedAdmin.js --email=admin@example.com --password=admin123 --name=PrimaryAdmin
# or
npm run seed-admin
```

---

## Frontend — setup & important files

This is a Create React App project located in `hostelsystem/`.

Key files:

- `src/App.js` — application routes and layout
- `src/HostelApply.jsx` — student application form
- `src/Auth/auth.jsx` — student login / register component
- `src/admin/*` — admin UI pages (login, applications, hostels, rooms, students)
- `src/utils/apiClient.js` — central fetch wrapper (if present)

Start dev server:

```powershell
cd hostelsystem
npm install
npm start
```

If you prefer the frontend to proxy API requests to the backend (avoid CORS during dev), add in `hostelsystem/package.json`:

```
  "proxy": "http://localhost:5000",
```

Or set `REACT_APP_API_BASE_URL` in your environment and ensure frontend uses it.

---

## Environment variables

Create a `.env` file in `hostelserver/` with at least:

- `MONGO_URI` — MongoDB connection string (example: `mongodb://localhost:27017/hostel`)
- `JWT_SECRET` — secret used for signing JWT tokens
- `PORT` — (optional) backend port, default 5000
- `ADMIN_EMAILS` — (optional) comma-separated list of emails considered admin if using env-based admin list

Frontend optional env:
- `REACT_APP_API_BASE_URL` — full backend base URL (example: `http://localhost:5000`) if you don't set proxy

---

## API overview (concise)

Base URL: http://localhost:5000 (development)

Auth (student)
- POST /api/auth/register — register
- POST /api/auth/login — login

Auth (admin)
- POST /api/admin/auth/login — admin login

Students
- POST /api/students/hostelApplication — submit application (auth optional)
- GET /api/students/me — get profile (requires student token)

Hostels
- GET /api/hostels — list hostels
- POST /api/hostels — create hostel (admin)
- GET /api/hostels/:id — get hostel
- PUT /api/hostels/:id — update (admin)
- DELETE /api/hostels/:id — delete (admin)

Rooms
- POST /api/rooms — create room (admin)
- GET /api/hostels/:id/rooms — list rooms for hostel
- GET /api/rooms/hostel/:hostelId — list rooms (alternate)

Admin (applications & allocations)
- GET /api/admin/applications — list applications (admin)
- POST /api/admin/applications/:id/approve — approve (admin)
- POST /api/admin/applications/bulk-approve — bulk approve (admin)
- POST /api/admin/run-allocation — run allocation algorithm (admin)

Admin student tools
- GET /api/admin/student/:roll — find student (admin)
- PUT /api/admin/student/:id — update student (admin)

Security: Use `Authorization: Bearer <token>` for protected endpoints. Admin tokens include admin type in payload.

---

## Common workflows

Student (register & apply)

1. Register (POST /api/auth/register) — get token and student object.
2. Login (POST /api/auth/login) — receive token.
3. Fill and submit application (POST /api/students/hostelApplication). If logged in, token links application to student.

Admin (approve & manage)

1. Ensure an admin account exists (run seed script or create via API)
2. Login (POST /api/admin/auth/login) to receive admin token.
3. Use admin dashboard or APIs to create hostels, rooms, review applications, approve, and run the allocation algorithm.

---

## Developer tips & next steps

- Validation: add request validation (Joi / Zod) to controllers to ensure clean payloads.
- Transactions: for production, use MongoDB transactions for multi-document operations (e.g., create hostel + rooms atomically).
- Tests: add unit and integration tests for critical flows (auth, create hostel/room, submit application, allocation algorithm).
- Frontend polish: centralize API client and error handling, add loading states, and improve responsive styling (a basic `src/styles/global.css` is included).

If you want, I can add:
- curl examples for each API endpoint,
- a small Postman/Insomnia collection,
- or a minimal test suite covering auth + a simple CRUD flow.

---

This README was updated to provide a concise developer-focused guide. If you'd like more detail in any section (examples, curl commands, or full API schema), tell me which sections to expand and I'll add them.

