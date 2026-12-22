# Assan Appointment — Full-Stack Healthcare Platform

A modern, production-oriented doctor appointment scheduling and telehealth workspace built with **Next.js 14 (App Router)**, **React 18**, **TypeScript**, **Tailwind CSS**, and **MongoDB / Mongoose**.

---

## Key Features

### Authentication & Security
- **Email/Password Authentication** (`bcryptjs` password hashing + `jose` signed HTTP-only JWT cookies)
- **Google OAuth 2.0** sign-in (`/api/auth/google`)
- **Forgot & Reset Password** via Nodemailer SMTP email links (`/forgot-password`, `/reset-password`)
- **Server-Side RBAC**: User role is always verified against MongoDB on every request
- **Security Hardening**: Zod input validation, CSRF `Origin` checks, login/registration rate limiting, `Cache-Control: no-store` on private dashboards, and atomic MongoDB unique sparse `slotKey` locking to prevent double bookings

### Role-Based Dashboards
- **Patient Portal (`/dashboard/patient`)**: Overview analytics, Sahiwal specialist directory with profile modal, real-time slot booking (In-Person & Video), live appointment countdown, cancellation tracking, printable Digital e-Prescriptions, and profile photo management
- **Doctor Workspace (`/dashboard/doctor`)**: 14-day trend charts, today's schedule, confirm/reject/complete workflow, working days/hours & slot duration settings, **Digital e-Prescription (Rx)** writer, **Monthly Clinical Report** (`/dashboard/doctor/reports` with PDF print & CSV export), and treated patients list
- **Admin Console (`/dashboard/admin`)**: Platform-wide analytics, user management with search/filter/pagination, safe role changes (with self-demotion & last-admin protection), and full appointment oversight

### Telehealth & Smart Statuses
- **Pre-Call Video Lobby**: Live camera/mic preview + private room launcher (`10 min` early join window, `30 min` grace period, automatic server-side expiry lock)
- **3-Status System**: Live countdown (`In progress` / `Time ended`), `Successfully Completed`, and `Cancelled by Patient / Doctor / Admin`
- **Optional Dark Theme** & instant dashboard loading skeletons

---

## Project Structure

```text
assan-appointment/
├── app/                # Next.js App Router pages, layouts, loading skeletons & thin API routes
├── backend/            # MongoDB connection, Mongoose models, controllers, services & scripts
├── frontend/           # Reusable UI components, charts, dashboards, modals & styles
├── shared/             # Shared TypeScript types, constants, date & slot utilities
├── tests/              # Vitest unit/integration tests, Playwright E2E & Selenium WebDriver tests
├── Dockerfile          # Multi-stage production Node 20 Alpine container
├── docker-compose.yml  # Local App + MongoDB container stack
└── middleware.ts       # Edge route protection & no-store headers
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your values:
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/assan_appointment
   JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
   APP_URL=http://localhost:3000
   ADMIN_NAME=System Administrator
   ADMIN_EMAIL=admin@assan.com
   ADMIN_PASSWORD=AdminSecure123!
   ```

3. **Seed database (Admin + Sahiwal Specialist Doctors):**
   ```bash
   npm run seed:admin
   npm run seed:demo
   ```

4. **Run the application:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Docker & Verification

```bash
# Typecheck, lint, build & test
npx tsc --noEmit
npm run lint
npm run build
npm run test:unit

# Docker build & run
docker build -t assan-appointment:v1 .
docker compose up --build
```
