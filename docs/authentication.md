# Authentication and permissions

## Login flow

The client sends `POST /auth/login` with username and password. The API verifies the password using Argon2id, checks account activation and lockout, and returns a short-lived bearer access token. It also creates a hashed refresh-token session.

Web refresh tokens are stored in an httpOnly, Secure in production, SameSite cookie. The web also receives a CSRF token that must accompany cookie-based mutations. Mobile clients receive the refresh token in the response body and store it in Expo SecureStore.

## Refresh and logout

`POST /auth/refresh` rotates the refresh token. An old refresh token cannot be reused: reuse revokes every refresh session in the same family. Logout revokes the family and clears web cookies.

Access tokens expire after 15 minutes. Refresh sessions expire after seven days by default.

## Account management

- Five failed logins lock an account for 15 minutes.
- Administrators can activate or deactivate users.
- Deactivation revokes all refresh sessions immediately.
- Administrators can create an assisted reset token; completion requires a password of at least 12 characters.
- Forced password change is marked on the authenticated principal.

## Permission model

`RolesGuard` checks exactly one role per user. `RecordAccessService` is the shared record policy for later modules:

- Admin: no clinical couple records; district aggregates are allowed.
- Doctor: couples within assigned PHCs; no silent case-sheet overwrite.
- Counsellor: only actively assigned couples.
- Couple: only partner profiles linked to that user's person record.

Out-of-scope couple record requests return 404. This does not reveal whether a record exists.

## Audit and security

The audit service appends actor, couple, action and entity IDs. It does not receive clinical values or request bodies. Helmet adds security headers, CORS has an explicit web origin and credentials, cookie routes validate CSRF, and the API applies a per-IP rate limit.
