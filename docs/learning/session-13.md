# Session 13: Mobile foundation and patient

I built the Expo patient app with login, patient navigation, a dashboard, profile and password change, reports, appointments and notifications. The API returns mobile refresh tokens in the response body. The app stores a refresh token with SecureStore and keeps the access token in memory. The shared API client and Zod schemas are reused instead of making separate mobile request types.

The patient portal is loaded into memory and is not saved as an offline patient-data cache. For a report, the app asks the API for a signed download URL. The API checks the signed request again when the file is fetched. The app downloads the file into its private cache, opens the native share or view flow, and removes the temporary file afterward.

## Request flow

1. The patient enters credentials on the login screen. The mobile login endpoint checks them and returns access and refresh tokens.
2. The auth provider keeps the access token in memory and saves the refresh token through Expo SecureStore. Protected requests use the shared API client.
3. When an access token expires, the client sends the refresh token to the mobile refresh endpoint, saves the rotated token and retries the request once.
4. The patient screen requests the portal projection from the API. The API checks the patient's role and record scope before returning dashboard, report, appointment and notification data.
5. To open a report, the app requests an authorized signed URL, downloads into app-private cache, opens the native share/view UI and deletes the temporary file.

## Why I made these choices

- I used Expo Router because it supplies the navigation structure and screen routes for the native app.
- I kept web cookie-based refresh separate from mobile body-token refresh so the browser's httpOnly cookie behavior stays unchanged.
- I used SecureStore for the long-lived refresh token and left the short-lived access token in memory.
- I kept portal records in memory and report bytes temporary so patient information is not deliberately persisted as an app cache.
- If a bundled font cannot load, the app logs a warning and continues with platform fonts rather than blocking startup.
- I did not include counsellor or other staff screens in this session.

## Viva questions

1. **Why does the mobile app use different refresh-token handling from the web app?**  
   A native app does not use the browser's same-site httpOnly cookie flow. It sends the refresh token to dedicated mobile endpoints and protects the saved token with SecureStore. The web flow remains cookie-based.

2. **Why does the app keep the access token in memory?**  
   It is short-lived and only needs to accompany requests while the app is running. Persisting it would leave a bearer credential in app storage.

3. **How is a report protected after the app gets a download link?**  
   The signed URL is short-lived, and the API checks authorization, release state, patient scope and any required sharing consent again when the file is fetched.

4. **Why does the app delete the temporary report file?**  
   The app needs a local file for the native viewer or share sheet, but deleting it afterward reduces the time patient report data remains in app cache.

5. **Was the Android flow tested against the running API?**  
   Not in this environment. The workspace checks passed, but Metro exited on a OneDrive `readlink` error before the app launched. The API-backed report flow still needs an Android-device check from a local non-OneDrive workspace.
