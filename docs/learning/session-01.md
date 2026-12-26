# Session 01 Learning

I built the foundation for the Santhana Lakshmi system. The repository is now a pnpm monorepo with separate web, mobile and API applications plus shared packages for types, validation, API calls and design tokens. I did not add any clinical feature or database model in this session.

A browser or mobile app sends an HTTP request to the NestJS API. Nest routes the request through a controller, while services hold database and application logic. Prisma connects the API to PostgreSQL. `GET /health` asks Prisma to execute a database query and reports whether PostgreSQL is connected. Swagger at `/docs` documents the API.

I chose pnpm workspaces because all applications share one dependency graph. I chose NestJS for typed REST modules, Next.js for a server-capable responsive website, Expo for Android and iOS, and Prisma for type-safe PostgreSQL access.

Environment variables are validated with Zod when the API starts, so missing database configuration stops startup instead of failing silently.

## Viva questions

**Why use a monorepo?** It keeps web, mobile and backend code in one repository and lets them reuse contracts and tooling.

**Why is `/health` useful?** It proves whether the API process can reach PostgreSQL.

**Why does Swagger exist?** It gives developers a browsable description of REST endpoints.

**Why separate shared packages?** They prevent web, mobile and API applications from redefining common types and validation.
