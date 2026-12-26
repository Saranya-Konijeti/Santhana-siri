# Session 16: Testing and security hardening

**Read first:** `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/spec/01-overview-and-roles.md`, `docs/spec/04-documents-and-patient-portal.md`, `docs/spec/06-data-security.md`, `docs/spec/08-architecture-and-quality.md`

## Endpoint-by-role review

| Endpoint group | Role policy | Enforcement and test evidence |
|---|---|---|
| Health, landing, login/refresh/logout/reset completion | Public or credential/token-authorized | Listed in `publicHandlers`; all other routes must have `JwtAuthGuard`. API E2E checks representative protected routes reject missing credentials. |
| Visitor aggregate | Public, aggregate-only | No patient or clinical fields are accepted or stored; visitor service tests verify only daily aggregate persistence. |
| Analytics dashboard, filters, register, published announcements | Admin, doctor, counsellor | `@Roles` metadata is checked against every `Role` value by the route-matrix test; service tests check couple-role denial and PHC scope. |
| Analytics announcement management and selected staff/organisation administration | Admin only | Explicit `@Roles(Role.ADMIN)` policies are tested for every role value; service tests cover non-admin denials and PHC scope. |
| Organisation lookup, teams, assignment, and activity | Authenticated staff, narrowed by operation | Service tests cover admin, doctor, and counsellor role checks and assigned-PHC/team boundaries. |
| Couple registration and counsellor couple lists | Counsellor only, assigned scope | Service tests reject other roles and out-of-scope records; registration tests cover duplicate and assignment scope. |
| Case history and clinical workflow | Doctor/counsellor staff, with section ownership; no admin or couple access | Case-history and clinical service tests cover role denials, record scope, section ownership, stale versions, review and sign-off. |
| Care workflow and staff notifications | Doctor/counsellor, assigned couple; notifications are owner-only | Service tests cover role, couple scope and notification ownership. |
| Staff document review and patient portal | Doctor/counsellor within staff scope; couple users see only their own released records and permitted shared records | Document tests cover review restrictions, direct-download denials, consent/release gates and patient projection. |
| Signed document download | Short-lived signed capability plus fresh release, consent and scope checks | E2E denies a tokenless request; document service tests cover revoked and out-of-scope access. |

The authorization-matrix test discovers all controller routes, requires each route to be explicitly classified or JWT-guarded, verifies every declared role policy has both JWT and role guards, and exercises every explicit policy against every role and a missing role (97 cases). Record-scope and service-owned role checks are covered by focused service tests listed above. There is not yet a full HTTP integration test for every route × role × record-scope combination; that remains a coverage limitation, not a claim of exhaustive integration coverage.

## Findings and fixes

| Severity | Finding | Result |
|---|---|---|
| High | Production dependency audit found 10 high and 6 moderate advisories. | Added targeted pnpm overrides and pinned `uuid` to 11.1.1 to keep Jest/ExcelJS CommonJS compatibility. `pnpm audit --prod` now reports no known vulnerabilities. |
| Medium | The doctor dashboard chart tooltip could extend beyond a 1440px viewport. | Fixed tooltip positioning and verified responsive E2E checks at 360, 768, and 1440px. |
| Low | API E2E expected the obsolete root greeting. | Updated the assertion to `Santhana Lakshmi API`; API E2E passes. |
| Low | The production per-IP rate limit of 100 requests/minute stopped the full browser suite during rapid test execution. | Kept the production default; added validated `API_RATE_LIMIT_MAX_REQUESTS` configuration and set 1000 only for the Playwright-started API. |
| Medium (remaining) | Role and record-scope rules are tested at the route-metadata and service layers, but not as a complete route × role × record-scope HTTP matrix. | Recorded as a remaining test-coverage limitation in `docs/PROGRESS.md`. |

No runtime clinical-data logging issue was found. A local API runtime probe sent a synthetic sentinel to a protected clinical route without credentials: it returned HTTP 401 and the sentinel did not appear in captured API stdout/stderr. Source review also confirmed the audit interceptor records actor/couple IDs, method and route only; it does not accept request bodies.

The PostgreSQL backup/restore drill succeeded: 49 public tables were restored into an isolated temporary database. The temporary restore database and dump file were removed.

## Not in this session
New features.

## Done when
- [x] All required checks pass; the remaining authorization-matrix coverage limitation is listed in PROGRESS.md.
- [x] End-of-session documentation steps in `.github/copilot-instructions.md` are complete. No commit was created.

## Verification

| Command/check | Result |
|---|---|
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass: 21 API suites / 182 tests, 8 API-client tests, and web/mobile foundation tests |
| `pnpm build` | Pass: NestJS API and Next.js production builds |
| `pnpm --filter api test:e2e` | Pass: 14 tests |
| `pnpm --filter web test:e2e` | Pass: 21 tests, including all four role workspaces |
| `pnpm audit --prod` | Pass: no known vulnerabilities |
| Accessibility/responsive checks | Pass for admin, doctor, counsellor and couple workspaces; no unnamed controls or horizontal overflow at 360/768/1440px |
| Clinical log probe | Pass: HTTP 401; synthetic body marker absent from captured API output |
| PostgreSQL backup/restore | Pass: 49 public tables restored; temporary objects cleaned up |

The required root commands were run after the final test-matrix typing fix. Existing mobile acceptance gaps from Sessions 13 and 15 remain documented in `docs/PROGRESS.md` and were not part of this session's test evidence.
