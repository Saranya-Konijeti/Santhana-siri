# Santhana Siri: standing instructions

Digital Counselling and Couple Care Management System for a district health programme (West Godavari, Andhra Pradesh).
Website (Next.js), mobile app (Expo), one NestJS API, one PostgreSQL database (Prisma), pnpm monorepo, TypeScript strict.

## How work is organised
- Requirements: `docs/spec/`. Source documents: `docs/reference/`.
- Work is split into `docs/sessions/session-NN.md`. Do ONLY the session you are asked to do.
- Start of every session: read `docs/PROGRESS.md`, `docs/DECISIONS.md`, the session file and the spec files it lists. Inspect the existing code. Then show a short plan and continue.
- Never delete or rewrite working code from an earlier session without saying why first.

## End of every session (all required)
1. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (from session 01 onward). Fix failures. Never skip, delete or weaken a test to make it pass.
2. Report the real command output summary. If something was not run or does not work, say so.
3. Update `docs/PROGRESS.md` (done, not done, known problems, next step) and `docs/DECISIONS.md`.
4. Write `docs/learning/session-NN.md`: what was built, how a request flows through it, why each choice was made, 3 to 5 questions a viva examiner might ask with short answers. Plain first-person student English, no marketing language.
5. Propose a git commit message. Do not push.

## Rules that are never broken
- No fake data paths: no mock API responses, static charts, hardcoded statistics or buttons that do nothing. Unfinished screens are not linked in the navigation.
- Every permission is enforced in the API, per role AND per record. Every protected endpoint has a test proving the wrong user is refused.
- Never invent clinical rules, diagnoses, referral priority or prescriptions. Software may show reminders taken word for word from the reference documents, labelled as reminders.
- No medication list, dosing or price information anywhere in the app.
- No field, note or upload label that records or reveals fetal sex (PC&PNDT Act).
- No Aadhaar or other government ID numbers.
- Only clearly labelled synthetic seed data. No real names from the programme documents.
- No clinical content in logs, URLs, notification text, analytics or unsecured device storage.
- No secrets in code; use `.env` and keep `.env.example` current.

## Code style
- Small files and components; feature folders; business logic in services, not controllers or UI.
- Docstrings on services and important functions; comments explain WHY.
- Shared types and Zod schemas live in `packages/`; web, mobile and API must not redefine them.
- Every user-facing string goes through i18n (English and Telugu) from the first screen.
- Use current stable library versions, check official docs when unsure of an API, and pin versions. Record them in DECISIONS.md.
