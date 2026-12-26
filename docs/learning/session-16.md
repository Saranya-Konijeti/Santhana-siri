# Session 16 learning notes

## What I built

I added an API authorization-matrix test that discovers controller routes, checks that each route is public/token-authorized or protected by the JWT guard, and checks every explicit role rule against all role values. I also added browser checks for accessibility and responsive layouts for all four roles. I fixed the stale API greeting assertion, a dashboard tooltip overflow, and a configurable request limit so the browser tests can run without weakening the production default. I added targeted dependency overrides after the production audit found advisories.

## How a request flows

A browser or mobile client sends a request to the NestJS API. The JWT guard authenticates protected routes, and any declared role guard checks the route's role policy. Service methods then apply the more specific rules: couple ownership, PHC/counsellor assignment, partner consent, document release, or notification ownership. The audit interceptor records only the authenticated actor/couple IDs and request method/route for writes; it does not copy the request body. The tests check these route rules and service-level restrictions separately.

The web E2E tests start the API with a higher rate-limit setting only for that test process. The normal API setting remains 100 requests per client IP per minute. During the backup drill, `pg_dump` wrote a custom-format dump, `pg_restore` loaded it into a temporary database, and a table count verified that 49 public tables were restored before cleanup.

## Why I made these choices

- I made route discovery part of the authorization test so a new controller route cannot be silently left out of the public/JWT classification.
- I tested explicit role metadata against every role, then relied on focused service tests for ownership and record scope. I did not claim to have an exhaustive route × role × record-scope HTTP matrix.
- I kept the production rate limit unchanged and only raised it in Playwright's API server configuration.
- I pinned `uuid` instead of using a floating patched range because the floating version broke the existing Jest/ExcelJS CommonJS import.
- I used a synthetic unauthenticated request for the runtime log probe. It returned 401, did not change a record, and its body marker did not appear in captured API output.
- I ran lint, typecheck, tests, builds, both E2E suites, the production dependency audit, and the backup/restore drill. All passed after I fixed the lint issues in the matrix test.

## Questions I might be asked

**Why is checking a role decorator not enough to prove record authorization?**  
A doctor may have a valid role but still be outside the couple's PHC scope. The service must check the specific record and assignment.

**Why did the Playwright API get a higher rate limit?**  
The serialized browser suite makes more than 100 requests in a minute. The test server gets a validated override, while the normal production default stays at 100.

**What does the route-matrix test prove?**  
It proves every discovered route is classified as public/token-authorized or JWT-protected, and that declared role policies are guarded and tested against every role value. Service tests cover record scope separately.

**How did I check that a clinical request body was not logged?**  
I sent a synthetic marker to a protected clinical write route without credentials, captured the local API output, confirmed a 401 response, and confirmed the marker was absent.

**Did I prove every possible permission combination?**  
No. The tests cover all explicit route-role metadata cases and focused service-scope cases, but not every route × role × record-scope combination in an HTTP integration matrix. That limitation is recorded for follow-up.
