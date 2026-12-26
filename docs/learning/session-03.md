# Session 03 Learning

I built authentication and permission infrastructure, but I did not build login screens. A login request sends username and password to NestJS. Argon2id verifies the password, and a short-lived JWT access token identifies the user. A separate random refresh token is hashed and stored in a refresh-session family.

Refresh rotation replaces an old token with a new token. If the old token is presented again, the API revokes the family. This prevents a stolen refresh token from quietly creating unlimited sessions. Account deactivation revokes every active session for that user.

RoleGuard checks one role. RecordAccessService checks whether the role is allowed to see a couple, PHC or own partner record. Out-of-scope requests return 404 rather than revealing existence.

I chose Argon2id because it is a strong password hash with memory and CPU cost. I chose separate web cookies and mobile refresh-token transport because browsers need CSRF protection and native apps need secure device storage.

## Viva questions

**Why store refresh-token hashes?** The database should not contain a reusable bearer token.

**What does refresh reuse detection do?** It identifies replay and revokes all sessions in the token family.

**Why use 404 outside a couple's scope?** It avoids confirming that an out-of-scope record exists.

**Why is RoleGuard not enough?** A role may access its module generally but not every record, so record access needs a separate policy service.
