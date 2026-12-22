# Assan Appointment — Verification Report

**Test Runner:** `npm test` (`backend/scripts/verify.ts`)  
**Target:** Live Next.js server (`http://localhost:3000`) + MongoDB (`assan_appointment`)  
**Build & Static Checks:** `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run build` (21/21 pages & API routes compiled)  
**Result:** **20 / 20 Passed**

---

## Executed End-to-End Scenarios

| # | Scenario | Endpoint / Check | Result |
|---|---|---|:---:|
| 01 | Patient registration succeeds | `POST /api/auth/register` (`HTTP 201`) | PASS |
| 02 | Doctor registration succeeds | `POST /api/auth/register` (`HTTP 201`) | PASS |
| 03 | Public admin registration rejected | `POST /api/auth/register` (`HTTP 400`) | PASS |
| 04 | Duplicate email registration rejected | `POST /api/auth/register` (`HTTP 409`) | PASS |
| 05 | User persisted in MongoDB | Direct Mongoose `User.findOne` check | PASS |
| 06 | Password stored as bcrypt hash | Verified `$2a$12$...` hash in MongoDB | PASS |
| 07 | Valid login issues HTTP-only JWT cookie | `POST /api/auth/login` (`HTTP 200`, `HttpOnly`) | PASS |
| 08 | Invalid credentials rejected | `POST /api/auth/login` (`HTTP 401`) | PASS |
| 09 | JWT verified and resolved via `/api/auth/me` | `GET /api/auth/me` (`HTTP 200`) | PASS |
| 10 | Cross-origin state mutation blocked (CSRF) | `PATCH /api/profile` with foreign `Origin` (`HTTP 403`) | PASS |
| 11 | Doctor updates availability & fee | `PATCH /api/profile` (`HTTP 200`) | PASS |
| 12 | Doctor slots generated from working hours | `GET /api/doctors/[id]/slots` (`6` slots returned) | PASS |
| 13 | Booking created & duplicate slot booking rejected | `POST /api/appointments` (`201`, second call `409`) | PASS |
| 14 | Role-enforced appointment lifecycle | Patient confirm `403`, Doctor confirm & complete `200` | PASS |
| 15 | Non-admin redirected from `/dashboard/admin` | `GET /dashboard/admin` (`307 -> /unauthorized`) | PASS |
| 16 | Non-admin blocked from `/api/admin/users` | `GET /api/admin/users` (`HTTP 403`) | PASS |
| 17 | Admin lists & searches users | `GET /api/admin/users?search=...` (`HTTP 200`) | PASS |
| 18 | Admin self-demotion prevented | `PATCH /api/admin/users/[id]/role` (`HTTP 400`) | PASS |
| 19 | Logout clears authentication cookie | `POST /api/auth/logout` (`Max-Age=0`) | PASS |
| 20 | Unauthenticated user redirected to `/login` | `GET /dashboard/patient` (`307 -> /login`) | PASS |
