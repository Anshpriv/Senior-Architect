---
name: AdmissionAI ERP Architecture
description: Key decisions and constraints for the AdmissionAI ERP system — auth, stack, DB, AI pipeline.
---

# AdmissionAI ERP — Durable Architecture Notes

## Auth
- Session-based email/password with bcryptjs (not Clerk, not Replit Auth).
- Session stored in memory (express-session), no connect-pg-simple — keep it simple.
- Default admin: `admin@admissionai.edu` / `admin123`; teacher: `teacher@admissionai.edu` / `admin123`
- Session augments Express Request with `userId` and `userRole` via global namespace declaration in `src/lib/auth.ts`.

**Why:** User is teacher/admin only, no student login. Cookie-based sessions are simpler and appropriate.

## File Upload
- multer + disk storage to `artifacts/api-server/uploads/` directory.
- Files served back at `/api/uploads/files/:filename`.
- Frontend uses raw `fetch` with FormData (NOT axios) to POST to `/api/uploads`.

**Why:** Orval-generated client can't handle multipart; raw fetch was explicitly requested.

## AI Processing
- Gemini 1.5 Flash via REST (`GEMINI_API_KEY` env var). Falls back to mock data if key not set.
- Processing is fire-and-forget background async (no queuing system).
- AI results stored in `ai_results` table; applied to student profile via POST `/api/ai/apply/:documentId`.
- `processDocumentInBackground()` lives in `src/lib/ai-processor.ts`.

## DB Schema (Drizzle + PostgreSQL)
- 9 tables: users, departments, students, documents, ai_results, processing_jobs, activity_logs, notifications, remarks.
- `lib/db/src/schema/index.ts` barrel-exports all.
- Run `pnpm --filter @workspace/db run push` to push schema changes.

## Enum Typing Gotcha
- `studentsTable.status` is a typed Drizzle enum — cannot use `eq(status, String(x))` with a plain string.
- Use `sql\`${studentsTable.status} = ${value}\`` to filter by status from query params.

**Why:** Drizzle's `eq()` overloads are strict and won't accept `string` where an enum literal is expected.

## Seed Data
- 15 students seeded with varied statuses, 97 documents, AI results for ~30 docs.
- Notifications, activity logs, remarks seeded.
- Departments: CS(1), IT(2), ELEX(3), MECH(4), CIVIL(5), MBA(6), MCA(7).

## Build Notes
- API server: `pnpm run typecheck:libs` must be run after adding new schema files (rebuilds the compiled lib that routes import from).
- Frontend uses `wouter` for routing with `base={import.meta.env.BASE_URL}`.
- Login page must not return `null` while `isLoading` — show spinner instead or redirect hangs visually.
