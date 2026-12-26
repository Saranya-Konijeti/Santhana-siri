# Session 01: Foundation

**Read first:** `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/spec/08-architecture-and-quality.md`

## Build
1. Summarise the whole system in under 20 lines and list contradictions or open questions in DECISIONS.md.
2. Create the pnpm monorepo: apps/api (NestJS), apps/web (Next.js + Tailwind), apps/mobile (Expo, empty shell), packages/shared-types, validation, api-client, design-tokens.
3. Strict TypeScript, ESLint, Prettier, root scripts (dev, lint, typecheck, test, build), env validation that fails fast, .env.example, .gitignore.
4. Prisma connected to PostgreSQL, GET /health, Swagger, one passing test per app, CI workflow.

## Not in this session
Any business feature, database models, UI design.

## Done when
- [x] Fresh clone + README steps starts API and web.
- [x] GET /health reports database connected.
- [x] End-of-session steps in `.github/copilot-instructions.md` are complete.
