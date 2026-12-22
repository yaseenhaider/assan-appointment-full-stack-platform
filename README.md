# Assan Appointment

A full-stack healthcare appointment platform for patients, doctors, and administrators. Patients can find local specialists, book in-person or video appointments, and manage prescriptions, while doctors and administrators use dedicated dashboards to manage care and platform activity.

**Live deployment:** [Assan Appointment on Vercel](https://assan-appointment-full-stack-platfo.vercel.app)

## Features

- **Patient portal:** Browse Sahiwal specialists, view doctor profiles and availability, book or cancel appointments, track appointment status, and access digital prescriptions.
- **Doctor workspace:** Manage availability and appointment slots, review and update appointments, write digital prescriptions, and view clinical reports with PDF printing and CSV export.
- **Admin console:** Review platform analytics, search and manage users, update roles with safeguards, and oversee appointments.
- **Authentication:** Email/password login, Google OAuth, password reset by email, signed HTTP-only JWT cookies, and server-side role checks.
- **Video appointment flow:** Pre-call camera and microphone preview, private room launch, and appointment-based join and expiry windows.
- **Security and reliability:** Zod input validation, origin checks for state-changing requests, rate limiting, protected dashboards, and atomic slot locking to prevent double bookings.
- **User experience:** Responsive dashboards, loading states, and optional dark theme.

## Technology

| Area | Technologies |
| --- | --- |
| Web application | Next.js 14 App Router, React 18, TypeScript |
| Styling and UI | Tailwind CSS, Lucide React |
| Data | MongoDB, Mongoose |
| Authentication and validation | `jose`, `bcryptjs`, Zod |
| Email | Nodemailer with SMTP |
| Testing | Vitest, Playwright, Selenium WebDriver |
| Containerization | Docker, Docker Compose |

## Project structure

```text
app/                 Next.js pages, layouts, and API routes
backend/             Database setup, models, services, controllers, and scripts
frontend/            Reusable components, dashboard UI, and styles
shared/              Shared types, constants, and utilities
tests/               Unit, end-to-end, and browser tests
Dockerfile           Multi-stage production image
docker-compose.yml   Application and MongoDB services
middleware.ts        Route protection and response headers
```

## Getting started

### Prerequisites

- Node.js 22 or later
- npm
- MongoDB (local instance or a hosted MongoDB connection string)

### 1. Install dependencies

```bash
npm ci
```

### 2. Configure environment variables

Copy the example file and edit the values for your environment:

```bash
cp .env.example .env.local
```

At minimum, configure:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/assan_appointment
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
APP_URL=http://localhost:3000
ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=use-a-strong-unique-password
```

`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` enable Google sign-in. `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` configure password-reset email. These integrations are optional for local development. Use real, private values for your deployment, and never commit `.env.local` or production secrets.

### 3. Seed initial accounts and demo doctors

```bash
npm run seed:admin
npm run seed:demo
```

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production server (after building) |
| `npm run lint` | Run ESLint |
| `npm run test:unit` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run test:selenium` | Run Selenium browser tests |
| `npm test` | Run the application verification script against a running app and database |
| `npm run test:coverage` | Run unit tests with coverage |

## Docker

Create `.env.local` as described above, then build and start the application and MongoDB:

```bash
docker compose up --build
```

The application is available at [http://localhost:3000](http://localhost:3000). Docker Compose connects the app container to its MongoDB service and persists database files in a named volume.

To build just the application image:

```bash
docker build -t assan-appointment .
```

## Deployment

The project is deployed on **Vercel**: [assan-appointment-full-stack-platfo.vercel.app](https://assan-appointment-full-stack-platfo.vercel.app). The URL is also set as this repository's homepage.

For a deployment of your own, configure the required environment variables in the hosting provider and use a hosted MongoDB instance reachable by the deployed application. Set `APP_URL` to the public application URL. If Google sign-in is enabled, add the production callback URL (`<APP_URL>/api/auth/google/callback`) to the OAuth client configuration. Configure SMTP credentials if password-reset email is required.

## Verification

The repository includes a [testing report](TESTING_REPORT.md) with the documented integration-test results. For a local production check, run:

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run test:unit
```
