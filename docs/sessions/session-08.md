# Session 08: Case sheet part 1: history

**Read first:** `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/spec/02-case-sheet.md`, `docs/spec/06-data-security.md`, `docs/spec/07-ui-ux-and-mobile.md`

## Build
1. API and multi-step web form: presenting complaint, female history (menstrual, dynamic obstetric records), male history, sexual history (encrypted, restricted), lifestyle and family.
2. Draft autosave to server, leave-page warning, version history, conflict detection, shared Zod schemas.

## Not in this session
Examination and later stages.

## Done when
- [x] A service test saves every history field and reads it back, including multiple ordered obstetric records.
- [x] Unanswered Yes/No stays "Not asked" through saved drafts.
- [x] Admin and couple/patient access is refused; out-of-scope staff access is also tested.
- [x] End-of-session steps in `.github/copilot-instructions.md` are complete.
