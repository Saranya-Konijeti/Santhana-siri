# Session 03: Authentication and permissions

**Read first:** `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/spec/01-overview-and-roles.md`, `docs/spec/06-data-security.md`

## Build
1. Login, logout, refresh rotation with reuse detection, forced password change, assisted reset, activation/deactivation, lockout, rate limiting (Argon2id).
2. Role guard plus a single record-access policy service used by all later modules.
3. Audit log service and interceptor. Security headers, CORS, CSRF for cookie routes.

## Not in this session
Login screens (session 05).

## Done when
- [x] Tests: valid, invalid, expired, reused token, deactivated user, wrong role, another couple's record.
- [x] End-of-session steps in `.github/copilot-instructions.md` are complete.
