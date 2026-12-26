# Session 13: Mobile: foundation and patient

**Read first:** `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/spec/04-documents-and-patient-portal.md`, `docs/spec/07-ui-ux-and-mobile.md`

## Build
1. Expo Router, splash, login, secure storage, shared API client and schemas, role navigation, patient dashboard, profile, reports (secure view/download, delete temporary files), appointments, notifications.

## Not in this session
Staff features.

## Done when
- [ ] Runs on an Android emulator or real phone against the same API.
- [ ] A report released on the web appears in the app.
- [x] End-of-session steps in `.github/copilot-instructions.md` are complete.

## Verification

The workspace checks pass: `pnpm lint`, `pnpm typecheck`, `pnpm test` (19 API suites / 84 API tests, plus web and mobile foundation tests), and `pnpm build`. The Expo checks pass: `npx @expo/agent-cli typecheck` and `npx @expo/agent-cli lint`.

`pnpm exec expo export --platform android` now succeeds and bundles 1,322 modules. The Metro `readlink` failure was fixed by removing the stale generated `apps/mobile/node_modules` directory and reinstalling the mobile workspace dependencies with `--package-import-method=copy`; no dependency manifest was changed.

The Android smoke run bundled and opened Expo Go, but its screenshot showed the app's font-loading startup error. Startup now logs the font error and continues with platform fonts as a fallback. I could not retest that change: ADB later returned no device output and hung, and the subsequent Expo device start failed at `adb devices -l`. The app has not been verified against the running API.

I started the local API for a health check; `/health` returned HTTP 200 with `{"status":"ok","database":"connected"}`. I stopped the API after the check. The report release-to-mobile flow remains unverified.

An additional direct `pnpm --filter api exec tsc --noEmit` using `apps/api/tsconfig.json` reports 10 existing type errors in API spec files. The required workspace `pnpm typecheck` passes using `tsconfig.build.json`; I did not change unrelated earlier-session tests.

To finish the device acceptance:

1. Set `EXPO_PUBLIC_API_URL` in the root `.env` to `http://10.0.2.2:3001` for an Android emulator. For a phone, use the development computer's LAN IPv4 address and keep the phone on that network.
2. Ensure PostgreSQL is running, then start the API and web app with `pnpm dev:api` and `pnpm dev:web`.
3. Confirm `adb devices -l` lists the emulator as `device`. From `apps/mobile`, run `npx @expo/agent-cli dev --android`, then sign in with a synthetic patient account.
4. Release a report to that patient in the web app. Confirm it appears under Reports in the mobile app and opens through the native share/view flow.

If the Metro `readlink` error returns, remove only the generated `apps/mobile/node_modules` directory and reinstall the filtered mobile workspace with `pnpm install --offline --filter mobile... --package-import-method=copy --virtual-store-dir node_modules/.pnpm`.

The workspace checks and Android bundle pass, but the two device-dependent acceptance items above remain unchecked.
