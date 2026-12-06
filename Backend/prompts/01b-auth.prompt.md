# Slice 01b: Authentication and roles

- Slice id: 01b-auth
- Branch: feature/backend-auth
- Depends on: 01a merged into develop
- Report to write: reports/01b-auth.report.md (see AGENTS.md > Reporting)

## Task
Implement authentication and roles in Backend/src. Do not modify files owned by others. Do not modify app.js (routers are already mounted); only fill in the auth routes file and the files listed here.

Install: bcrypt, jsonwebtoken (express-validator exists).

1. models/user.model.js: name, email (unique, lowercase), password (select:false), role (USER_ROLES, default requester), isActive (default true), timestamps. pre-save hash with bcrypt only if modified. Methods: isPasswordCorrect(pw), generateAccessToken() using JWT_ACCESS_SECRET/JWT_ACCESS_EXPIRY with payload { _id, role }.
2. middlewares/auth.middleware.js: verifyJWT (token from cookie accessToken or Authorization: Bearer; load user; reject inactive) and authorizeRoles(...roles) -> 403 via ApiError.
3. controllers/auth.controller.js + routes/auth.routes.js with express-validator rules: POST /register (public, ALWAYS creates role requester, ignore any role in body), POST /login (sets httpOnly cookie, sameSite lax, secure in production, and also returns the token in JSON), POST /logout (verifyJWT), GET /me (verifyJWT). Never return the password.
4. scripts/seedUsers.js: creates one admin and one dispatcher from env vars SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD/SEED_DISPATCHER_EMAIL/SEED_DISPATCHER_PASSWORD (add placeholders to .env.example). Idempotent. Add npm script "seed:users".

## Acceptance criteria (give curl commands and real output)
1. Register succeeds and the response contains no password.
2. Register ignores a role sent in the body (a user posting role "admin" still becomes requester).
3. Duplicate email returns 409.
4. Login succeeds; /me works with the cookie and with a Bearer token.
5. Wrong password returns 401.
6. A requester calling a TEMPORARY route protected by authorizeRoles("admin") gets 403 (remove the temporary route afterwards).
7. npm run seed:users run twice does not create duplicates.

## Report extras
- Show the final JSON shape of /register, /login and /me responses.
- State the JWT expiry and cookie options actually used.
