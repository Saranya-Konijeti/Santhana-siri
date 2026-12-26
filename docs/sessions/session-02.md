# Session 02: Database schema and seed

**Read first:** `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/spec/01-overview-and-roles.md`, `docs/spec/02-case-sheet.md`, `docs/spec/03-counselling-referral-followup.md`, `docs/spec/05-records-and-kpis.md`, `docs/spec/06-data-security.md`

## Build
1. Design the full Prisma schema with relations, enums, indexes and unique constraints. Show the model list and relationships BEFORE writing the migration.
2. Sequences and ID generator with check character.
3. Migration, plus seed: PHCs, villages, investigation catalogue (master data) and clearly synthetic users for all four roles with two teams and about 30 couples in varied states.
4. docs/database-schema.md with a Mermaid ER diagram.

## Not in this session
Controllers or screens.

## Done when
- [x] Migration runs on an empty database; seed can run twice without duplicates.
- [x] Every field in spec 02 and 03 maps to a column. Include that mapping table in the docs.
- [x] End-of-session steps in `.github/copilot-instructions.md` are complete.
