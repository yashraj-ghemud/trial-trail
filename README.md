<p align="center">
  <img src="./.github/readme-assets/signal.gif" alt="Animated signal / product visual for trial-trail" width="100%" />
</p>

<h1 align="center">trial-trail</h1>

<p align="center"><strong>A full‑stack Smart Reimbursement Management System (monorepo) with a React + Vite client and a Node + Express server. The repository contains a working frontend shell, some backend controllers and route wiring, and dev scripts — several referenced backend modules and the Prisma schema are not present in the supplied files.</strong></p>

<p align="center"><code>REPO//SIGNAL</code> · <code>SIGNAL / PRODUCT</code> · <code>LOOPING README EXPERIENCE</code></p>

## Live signal

| Lens | Readout |
| --- | --- |
| Portfolio lane | **SIGNAL / PRODUCT** |
| Code surface | **76** tracked files observed |
| Primary materials | **JavaScript, React TSX, JSON, TypeScript** |
| Verification | **0** test-related files observed |

> A moving scan of the project surface. The animated frame above is a lightweight visual signature; the sections below remain the source of truth for implementation details.

## Motion map

`SIGNAL` → `SHAPE` → `RELEASE`

Use the animated banner as the first signal, then move into the implementation dossier. The recommended next step is to verify the documented setup command against the repository scripts before extending the project.

<details open>
<summary><strong>Open the full project dossier</strong></summary>

## Overview
This repository implements a two‑tier monorepo:
- client/ — React (TypeScript) app scaffolded with Vite, Tailwind CSS and role‑based routing.
- server/ — Express server using Prisma client for DB access and several API route registrations.

The source shows a feature-rich product (OCR, multi‑currency, approvals, analytics) described in the README, but several important server files and the Prisma schema are missing from the supplied dossier.

## What it does
Observed, implemented pieces:
- React frontend app shell with protected, role‑based routes and an AppShell (client/src).
- Express server entrypoint that wires many API routes and exposes a health check endpoint (server/src/index.js).
- Notification controller implemented (server/controllers/notificationController.js).
- Partial analytics controller (server/controllers/analyticsController.js).
- A client service worker (client/public/sw.js) offering offline caching / background sync logic (file is truncated and contains a bug: uses localStorage).
- Vite config proxies /api to the backend (client/vite.config.ts).

Many other features are described in the repository README but do not have full implementations in the supplied files.

## Key capabilities
- Role‑based frontend routing and ProtectedRoute logic.
- Express server with route wiring and a GET /api/health endpoint.
- Notification API controller implemented on the server.
- Partial analytics controller for dashboard data.
- A service worker registered in the client for offline/cache behavior.
- Vite proxy configuration for local dev convenience.
- Tailwind CSS and design tokens present for frontend styling.

## Technology
Stack elements observed in the repository (from manifests and code):
- Frontend: React 18, TypeScript, Vite, Tailwind CSS, Zustand, @tanstack/react-query, framer-motion.
- OCR (declared): tesseract.js.
- Backend: Node.js, Express, Prisma ORM (referenced), jsonwebtoken (JWT), bcryptjs, multer, axios.
- Dev tooling: concurrently, nodemon, TypeScript, ESLint (configs referenced).

## Repository structure
Top-level items present:
- DEPLOYMENT_GUIDE.md
- QUICK_START.md
- README.md (this file will replace/update)
- START_BACKEND.bat, START_FRONTEND.bat, START_SYSTEM.bat
- client/
- server/
- package.json (root)

High-level project layout (as documented in repo README):
- client/ — React frontend (src/, public/, vite.config.ts)
- server/ — Express backend (src/controllers, src/routes referenced; prisma/ referenced in README but schema not supplied)
- root package.json contains dev scripts to run both client and server concurrently.

## Getting started
What is present:
- Root package.json scripts:
  - "dev": runs both client and server concurrently
  - "dev:client": cd client && npm run dev
  - "dev:server": cd server && npm run dev
  - "build": cd client && npm run build
  - "start": cd server && npm start
  - "install:all": installs dependencies in root, client, and server

Prerequisites (as documented in the repo README):
- Node.js 18+ (documented in existing README excerpt)
- npm or yarn

Minimal quick path for contributors to inspect and run locally:
1. Clone the repository.
2. From the repo root run: npm run install:all
3. Inspect key manifests and entrypoints before starting:
   - root package.json
   - server/src/index.js (route wiring, environment usage)
   - server/controllers/notificationController.js and server/controllers/analyticsController.js
   - client/vite.config.ts (proxy)
   - client/src/App.tsx (routing and ProtectedRoute)
   - client/public/sw.js (service worker)
4. Attempt to start dev servers: npm run dev

Important: several required backend modules and Prisma artifacts are missing from the supplied files. Starting the servers may fail until those files and environment configuration are restored or provided.

## Configuration
What the repo expects (documented in the existing README and visible in code):
- Environment variables referenced in documentation and code include: JWT_SECRET, PORT, CLIENT_URL and a client VITE_API_URL. However, no .env.example or .env files are present in the supplied files.
- The project references Prisma and a SQLite database (prisma/schema.prisma and dev.db referenced in README), but prisma/schema.prisma and migrations/dev.db are not included in the supplied dossier.

How contributors can inspect configuration:
- Review server/src/index.js to see which env variables the server reads and which routes are registered.
- Check client/vite.config.ts to confirm the Vite proxy settings.
- Search server/ and client/ for process.env usage to enumerate required variables.

## Development and quality notes
Known strengths:
- Clear monorepo separation (client/ and server/).
- Modern frontend stack and ergonomics (Vite, TypeScript, React Query, Tailwind).
- Some production‑minded pieces present (service worker, analytics controller, notifications).

Important gaps and quality issues found in the supplied files:
- Many server route modules and controllers referenced by server/src/index.js are not present (e.g., routes/auth.js, routes/users.js, routes/expenses.js).
- Prisma schema (prisma/schema.prisma) and dev.db are not included.
- Auth middleware (verifyToken) is imported by controllers but its implementation is not supplied.
- Service worker (client/public/sw.js) is truncated and incorrectly uses localStorage (Service Workers cannot access localStorage).
- No test suites, and the server package.json test script is a placeholder that fails.
- No CI/CD configuration files are present.

Suggested immediate improvements (non‑speculative, based on gaps):
- Restore or add the missing server route modules and the Prisma schema/prisma migration artifacts.
- Provide a .env.example listing required environment variables.
- Fix the service worker to avoid use of localStorage (use IndexedDB or postMessage patterns).
- Add auth middleware implementation referenced by controllers.

## Safety and responsible use
Security and correctness items observed:
- Auth middleware (verifyToken) is missing from supplied files — cannot verify token validation, expiry handling, or refresh strategy.
- Client/service worker flow shows JWT usage in localStorage in places; storing JWT in localStorage is susceptible to XSS. Consider secure httpOnly cookie patterns or document the threat model if localStorage is used.
- Service worker contains a functional bug: it attempts to access localStorage from worker context; this will break offline submission flows.
- No .env.example present; secrets handling is not documented in the supplied files — do not commit actual secrets to the repo.
- No explicit HTTP security middleware (e.g., helmet) observed in server/src/index.js in the supplied files.

Contributors should treat missing auth and configuration files as blocking for secure local testing and avoid running the project in production without restoring those components.

## Contributing
- Open issues for missing files, runtime errors, or security findings.
- Provide PRs that restore or add the missing backend controllers, routes, and the Prisma schema.
- Before running dev servers, inspect server/src/index.js and the server controllers to ensure required modules and env variables are present.
- Maintain clear commits for any changes that introduce or restore secrets/config files; add a .env.example to document required environment variables.

## License
- The root package.json includes "license": "ISC". No separate LICENSE file was present in the supplied dossier.

</details>

---

<p align="center"><sub>README motion system · visual layer by RepoSignal · implementation details remain project-specific</sub></p>
