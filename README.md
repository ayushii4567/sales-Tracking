# INS Track — Field Sales Visit Tracking & Geolocation System

Developed by **iNext Software Solutions Pvt. Ltd.** (Raipur, Chhattisgarh).

## Overview

INS Track is a role-isolated MERN web platform designed for real-world field sales visit management:

- **Visit Check-In & Authentic GPS Capture**: Captures live browser latitude, longitude, accuracy (`±m`), and server-derived timestamps (`Asia/Kolkata` by default). Prevents concurrent open visits at both controller and MongoDB partial unique index levels.
- **Active Visit Tracking**: Tracks active customer meetings across refreshes using server-created timestamps (`createdAt`).
- **Visit Check-Out & Idempotency**: Captures fresh check-out GPS when available, computes server-side duration in minutes, saves optional check-out summary remarks, and handles network retry idempotency safely.
- **Visit History & Admin Audit Inspection**: Sales representatives view only their own visit history; Administrators monitor all field representatives, filter by representative/date/status/search, and inspect GPS coordinates with Google Maps links.
- **Employee Management (Admin)**: Create field representative accounts with unique auto-generated Employee IDs (`EMP101+`), bcrypt-hashed passwords, profile photo compression (`< 500 KB`), territory assignment, password resets, and Active/Inactive status controls.

## Tech Stack

- **Frontend**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Lucide React
- **Backend**: Express 5, Mongoose 9 (MongoDB Atlas), JSON Web Tokens (`jsonwebtoken`), `bcryptjs`
- **Deployment Target**: Vercel Serverless Functions (`api/index.js` -> `server/server.js`) + Static Vite SPA (`dist/`)

## Routes

- `/login` — Role-based authentication portal (`employeeId` or email + password)
- `/admin/visits` — Admin visit monitoring table & GPS inspection drawer
- `/admin/employees` — Admin sales representative directory, CRUD modals & profile drawer
- `/employee/visit-action` — Mobile-first check-in / active visit timer / check-out workflow
- `/employee/visits` — Personal field visit history

## Environment Variables

Configure these variables in your environment (never commit `.env` or secret values):

- **Server / Vercel Environment**:
  - `MONGO_URI` — MongoDB Atlas connection string
  - `JWT_SECRET` — Cryptographically strong secret (>= 32 chars in production)
  - `CLIENT_URL` — Allowed frontend origin(s), comma-separated
  - `NODE_ENV` — `development` or `production`
  - `APP_TIMEZONE` — Optional timezone override (defaults to `Asia/Kolkata`)
- **Frontend (Optional)**:
  - `VITE_API_URL` — Defaults to same-origin `/api` in production, `http://localhost:5000/api` in `vite dev`

## Local Verification & Commands

```bash
# Lint source files
npm run lint

# Build production bundle
npm run build

# Run backend security & serverless API suite
node --test server/tests/hardening.test.js server/tests/serverless.test.js
```
