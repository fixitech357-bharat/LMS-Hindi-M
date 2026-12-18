# XTutiRaiseUp

Enterprise Hindi learning platform: **Learn Hindi through Tamil & English**.

This repository contains a production-oriented MVP foundation for web, API, database, payments, notifications, analytics, and future mobile apps.

## Apps

- `apps/web` — Next.js 15 + React 19 student/tutor/admin responsive web app.
- `apps/api` — ASP.NET Core 9 Clean Architecture API with Identity, JWT, EF Core, PostgreSQL, Redis-ready services, SignalR-ready chat, and Razorpay-ready endpoints.

## Packages

- `packages/ui` — reusable UI primitives.
- `packages/types` — shared roles, DTOs, and domain types.
- `packages/services` — typed frontend API client.
- `packages/hooks` — shared React hooks.
- `packages/utils` — formatting and helper utilities.
- `packages/config` — shared app configuration.

## Quick setup

### If npm access is blocked

This Codex sandbox may block npm registry access. A no-install preview is included so you can still inspect the product UI locally:

```bash
node tools/offline-preview.mjs
```

Open `http://localhost:3000`.

The real Next.js app still requires `pnpm install`.

### Full setup

1. Copy environment files:

   ```bash
   cp .env.example .env
   cp apps/web/.env.example apps/web/.env.local
   cp apps/api/.env.example apps/api/.env
   ```

2. Start infrastructure:

   ```bash
   docker compose up -d
   ```

3. Install web dependencies:

   ```bash
   pnpm install
   ```

4. Run web:

   ```bash
   pnpm dev:web
   ```

5. Run API after installing the .NET 9 SDK:

   ```bash
   cd apps/api/src/XTutiRaiseUp.Api
   dotnet run
   ```

## Local URLs

- Web: `http://localhost:3000`
- API: `http://localhost:5000`
- Swagger: `http://localhost:5000/swagger`

## Database

The normalized PostgreSQL schema is in:

- `database/migrations/001_initial_schema.sql`
- `database/seed/001_seed_data.sql`

## Current delivery scope

This is a complete enterprise-ready MVP foundation, not a disposable mockup. It includes:

- Role model and permission matrix.
- 100-day learning roadmap schema and UI.
- Student dashboard, course catalog, course detail, lesson player, practice, tests, subscription, support, profile.
- Tutor dashboard and course builder entry points.
- Admin dashboard, users, courses, media, subscriptions, payments, tickets, audit logs, settings entry points.
- ASP.NET Clean Architecture API with 70+ typed REST endpoints and service boundaries.
- Razorpay webhook/checkout structure ready for keys.
- FCM notification-ready database and service boundary.
- SignalR chat-ready structure.
- Docker, GitHub Actions, and environment templates.

Razorpay live credentials, Google/Apple OAuth credentials, Firebase credentials, and Cloudflare R2 keys should be added only in environment variables/secrets.
