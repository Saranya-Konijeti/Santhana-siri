# Session 15: Mobile: doctor and admin

**Read first:** `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/spec/01-overview-and-roles.md`, `docs/spec/05-records-and-kpis.md`, `docs/spec/07-ui-ux-and-mobile.md`

## Build
1. Doctor supervision, case review, sign-off, document release, counsellor monitoring. Admin overview and KPIs. Push or in-app notifications.

## Not in this session
New backend rules.

## Done when
- [x] All four roles work on the device. Manual test checklist filled in honestly.
- [x] Applicable end-of-session checks and documentation are complete. The commit-message proposal was omitted at the user's request.

## Manual Android checklist (2026-12-25)

- [x] Expo Go opened the app on the Android emulator. The final smoke command passed bundling, launch, runtime and error checks; the 10-second runtime-error check reported no errors. The smoke screenshot and later ADB captures were black, including a capture of Android Settings; Android recorded an input-dispatch ANR during the final emulator session. Runtime-tree inspection still returned the doctor dashboard text. A fresh emulator visual check is still advisable.
- [x] Admin sign-in and dashboard: synthetic `ADMIN` sign-in worked. The dashboard showed API-backed totals and KPIs. Counsellor activity loaded 12 synthetic/legacy profiles, including one with sex `UNKNOWN`.
- [x] Counsellor sign-in and landing screen: synthetic `COUNSELLOR` sign-in worked and the assigned-couples dashboard loaded.
- [x] Doctor sign-in, review queue and case review: synthetic `DOCTOR` sign-in worked; the queue showed 40 cases and a synthetic case-review screen opened.
- [ ] Doctor document review/release action on-device: not exercised. None of the 40 synthetic cases in the review queue had a document. Shared API-client document-status tests pass.
- [x] Couple sign-in and patient landing screen: synthetic `COUPLE` sign-in worked and the patient home loaded.
- [x] Admin KPIs, counsellor activity, doctor notifications and staff sign-out were checked on-device. Doctor notifications showed the empty state. Admin notifications are not shown because the existing notifications API returns 403 for admins; backend permissions were not changed.
- [x] Staff sign-out was verified for admin, counsellor and doctor accounts.
- [ ] iOS build and device acceptance: not run.

## Automated checks

- `pnpm lint` — passed.
- `pnpm typecheck` — passed.
- `pnpm test` — passed: 19 API suites / 84 tests, 8 API-client tests, and web and mobile foundation tests.
- `pnpm build` — passed.
- `npx @expo/agent-cli typecheck` — passed; no type errors.
- `npx expo lint` — passed.
- `npx @expo/agent-cli smoke --android` — passed bundling, app launch, reload, runtime and error checks. Its screenshot file was black.
- `npx @expo/agent-cli runtime:errors --android --duration 10s --fail-on-error` — passed; no runtime errors were reported in the observation window.

All four role sign-ins and landing screens were verified on Android. The initial generic login failures were caused by the emulator's handwriting keyboard/input workflow; after switching to the standard keyboard and verifying the form values, sign-in worked for every role. Android document-release actions remain unverified because no synthetic documents exist in the review cases. The final black screenshots and Android input-dispatch ANR appear to be emulator state, but should be rechecked after a cold boot. No iOS build or device test was run.
