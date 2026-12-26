# Session 14 learning notes

## What I built

I added a role-guarded counsellor area to the Expo app. It has an assigned-couples dashboard, registration, a five-step case-history form, counselling and follow-up forms, and report upload using the camera or a system file picker. The screens support English and Telugu.

## How a request flows

The screen calls the shared `ApiClient`. It adds the mobile access token and sends the request to the existing API route. The shared Zod schemas validate the request and the returned data. The API checks the counsellor role and active couple or PHC assignment before it reads or changes a record. A case-history save includes the last section version, so the API rejects a stale save instead of overwriting a newer one. The web case-history screen reads the same database records through the same API.

For a report, the picker supplies a file handle. The app sends it as multipart form data through Expo's fetch implementation. It does not save a clinical copy in app storage. The API checks the file content and stores it privately.

## Why I made these choices

- I reused the existing APIs and validation schemas so mobile and web use the same case fields.
- I kept unsaved clinical edits in memory and added an unsaved-changes warning. The form saves one section at a time to the server.
- I require both partner consents before showing sexual history. The API remains responsible for checking consent and encrypting that data.
- Registration credentials are shown in temporary screen state only. Leaving the result screen removes them from the route.
- I used Expo SDK-compatible picker packages and checked their Expo Go status before the Android smoke test.
- I signed in with the seeded synthetic counsellor on Android, saved a synthetic history marker, and confirmed the web case-history page displayed the same value as version 1.

## Questions I might be asked

**Why does the case form send an expected version?**  
It prevents a stale phone form from replacing a newer change saved on the web or another device.

**Where are unsaved clinical changes stored?**  
Only in the screen's memory. They are not written to local storage or a device file.

**Does the sexual-history consent checkbox provide security by itself?**  
No. It controls what the screen displays. The API checks access and consent and encrypts the stored section.

**Why does the upload request omit a `Content-Type` header?**  
The fetch implementation must add the multipart boundary. Setting the header manually can make the body unreadable by the server.

**Was the phone-to-web acceptance test completed?**  
Yes. I saved `Synthetic-phone-web-sync-check-20261225` on Android for the synthetic couple and confirmed the same value on the web as case-history version 1. I used only seeded synthetic data.
