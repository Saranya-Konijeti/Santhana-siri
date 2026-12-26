# Session 17 learning notes

## What I built

I wrote a setup-focused README, architecture and API references, four role manuals, a deployment guide, a production review checklist and an implementation report. I updated project progress and decisions. I checked the route list against NestJS controllers, the model list against Prisma, the screen list against the app routes, and the test summary against commands I ran.

## How a request flows through the project

A web or mobile screen sends a request to the shared NestJS API. The API validates data with shared Zod schemas, checks the signed-in user's role, then checks their record assignment or partner access in the service. Prisma reads or writes PostgreSQL. Document bytes go to private storage and the API rechecks release and consent before serving a signed download. Audit records keep action and identity metadata without copying clinical request bodies.

## Why I made these choices

- I documented what the source actually does instead of treating the requirements as proof that a feature works.
- I used separate user manuals so each role can follow its own permitted workflow and privacy rules.
- I documented the migration drift, mobile acceptance gaps, pending programme decisions and local-only rate limiter as blockers, because hiding them would make deployment instructions unsafe.
- I listed the live Swagger endpoint as the payload authority rather than guessing request shapes in a static table.
- I recorded the exact test output from this session and kept historical E2E/backup evidence separate.

## Questions I might be asked

**Why does a doctor need both a role check and a PHC check?**  
A role only says the user is a doctor. The PHC assignment proves that this doctor may access this particular record.

**Why does the API return 404 for an out-of-scope case?**  
It avoids confirming that another staff member's or couple's record exists.

**Why must the case-sheet encryption key be backed up?**  
The database stores encrypted history. If its key is lost or changed, the application cannot decrypt those existing records.

**Does a passing build mean the mobile app is ready for production?**  
No. The workspace build does not create a native binary, and some Android sign-in flows and all iOS acceptance still need device testing.

**Why is production still blocked after all four workspace checks passed?**  
Those checks prove code quality for the tested command set, not institutional, legal, clinical or security approval. The known acceptance and infrastructure gaps also remain.

