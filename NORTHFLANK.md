# Deploy on Northflank (API + Web + PostgreSQL + Cloudinary)

This project has two services and one database:

| Part | Folder | Dockerfile | Port |
| --- | --- | --- | --- |
| Go API | `apps/api-go` | `apps/api-go/Dockerfile` | 4000 |
| Web (React + Tailwind) | `apps/web` + `packages/shared` | `Dockerfile.web` (build context: repo root) | 8080 |
| PostgreSQL | Northflank Postgres addon | managed | 5432 |

## 1. Accounts and keys you need

**Cloudinary (image and file uploads)**
1. Create a free account at cloudinary.com.
2. Open Dashboard and copy: Cloud name, API key, API secret.
3. Put them in the API service env:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
4. If these are empty, the API saves files to local disk (`/tmp/uploads` in the container). That disk is lost on every redeploy. Set the keys for production.

**Northflank**
1. Create an account at northflank.com and a project.
2. Add a **PostgreSQL** addon in the same project. Copy its internal connection string.
3. Create the API service from this Git repo:
   - Build type: Dockerfile, path `apps/api-go/Dockerfile`, context `apps/api-go`.
   - Port: 4000, public.
   - Env: `DATABASE_URL` (from the Postgres addon), `PORT=4000`, `JWT_SECRET` (long random text), `PUBLIC_BASE_URL` (public API URL), `APP_PREFIX=QHL`, Cloudinary keys, `RAZORPAY_*`, `SMTP_*`, `GOOGLE_CLIENT_ID`, `GEMINI_API_KEY` (optional).
4. Create a one-off job with the same API image and command `/app/seed`. Run it once to create the tables and the clean seed data (33 users, 4 courses, 16 lessons, 12 study notes, 25 game questions, 6 AI knowledge entries, 8 videos). Warning: the seed job clears all tables first.
5. Create the Web service from the same Git repo:
   - Build type: Dockerfile, path `Dockerfile.web`, context `.` (repo root).
   - Build arg `VITE_API_URL` = public API URL (for example `https://api-xxxx.northflank.app`, no trailing slash).
   - Build arg `VITE_GOOGLE_CLIENT_ID` = your Google OAuth client ID (optional).
   - Port: 8080, public.
6. Open the Web URL and log in with a seeded account.

## 2. Optional keys

| Env | Effect when empty |
| --- | --- |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Payments run in test mode with a simulated gateway. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | OTP codes are shown in the API response (test mode), not emailed. |
| `GOOGLE_CLIENT_ID` (API) and `VITE_GOOGLE_CLIENT_ID` (Web build arg) | Google login button is hidden. |
| `GEMINI_API_KEY` | `/ai/ask` answers from the `ai_knowledge` table instead of Gemini. |

## 3. Notes

- The API runs `schema.sql` migrations on start.
- `PUBLIC_BASE_URL` must be the public API URL so uploaded file links open correctly.
- Seed accounts use password `password123`: `superadmin@quickhindi.com`, `admin1@quickhindi.com`, `tutor1@quickhindi.com`, `student1@quickhindi.com` ... `student25@quickhindi.com`. Change the passwords before real use.
