# Slice 01a: Backend foundation

- Slice id: 01a-foundation
- Branch: feature/backend-foundation
- Depends on: nothing
- Report to write: reports/01a-foundation.report.md (see AGENTS.md > Reporting)

## Task
You are working in the Backend/ folder of an Express.js + MongoDB (Mongoose) ES-module project (src/ layout: app.js, index.js, constants.js, db/, controllers/, routes/, middlewares/, models/, services/, sockets/, utils/). Teammates own other modules, so do NOT overwrite any file that already has content, other than the files listed below. No Docker, no Postman, no extra frameworks.

Fix and implement ONLY this:

1. utils: rename ApiResonse.js to ApiResponse.js. Rewrite it as a plain class (no extends/super) with constructor(statusCode, data, message = "Success") and fields statusCode, data, message, success (statusCode < 400). Keep ApiError(statusCode, message, errors = [], stack = ""). Add utils/asyncHandler.js (wraps async route handlers and forwards errors to next).
2. constants.js: DB_NAME = "Intelligent-Route-Prediction". Also export shared enums: USER_ROLES (requester, dispatcher, admin); EMERGENCY_STATUS (pending, assigned, completed); EMERGENCY_TYPES (medical, fire, accident, rescue); PRIORITY_LEVELS (low, medium, high, critical); VEHICLE_TYPES (ambulance, fire_truck, rescue); VEHICLE_STATUS (available, assigned, unavailable); ROADBLOCK_CATEGORIES (accident, construction, flooding, congestion, closure); ROADBLOCK_SEVERITY (partial, full_closure); TRAFFIC_CONDITIONS (clear, moderate, heavy); DATA_SOURCES (user-created, admin-reported, simulated, provider). Export each as a frozen object whose values are the strings above (for example EMERGENCY_STATUS.PENDING === "pending") plus an array helper (for example Object.values(EMERGENCY_STATUS)).
3. db/connectDB.js: use mongoose.connect(process.env.MONGO_URI, { dbName: DB_NAME }); fix log typo; log host; exit(1) on failure.
4. app.js: CORS origin from process.env.CORS_ORIGIN (comma-separated list supported) with credentials; keep existing body parsers, static and cookie-parser; add GET /api/health returning ApiResponse; mount routers at /api/auth, /api/emergencies, /api/vehicles, /api/roadblocks, /api/routes; add a 404 handler and the error middleware LAST.
5. routes: for every file in routes/ that is empty or missing (auth, emergency, vehicle, roadblock, and create route.routes.js), create a minimal stub that default-exports an empty express Router, so app.js can mount everything. Never touch routes files that already contain code.
6. middlewares/error.middleware.js: notFound + errorHandler producing { success:false, statusCode, message, errors } and handling ApiError, Mongoose ValidationError, CastError, duplicate key (11000), and JWT errors. Hide stack traces unless NODE_ENV=development.
7. middlewares/validate.middleware.js: run express-validator validationResult and throw ApiError(400, "Validation failed", errorsArray) on failure.
8. index.js: first line import "dotenv/config". Remove unused imports. Connect DB, then create an http server from app, attach a Socket.IO Server (CORS from the same env), call registerTrackingSocket(io) imported from sockets/tracking.socket.js (if that file is empty, create a stub exporting that named function that does nothing), and listen on process.env.PORT || 8000. Handle server "error" events and log the actual port.
9. Add .env.example (PORT, MONGO_URI, CORS_ORIGIN, NODE_ENV, JWT_ACCESS_SECRET, JWT_ACCESS_EXPIRY, OSRM_BASE_URL) with placeholders only. Make sure .gitignore ignores .env, node_modules and reports/. Add "dev" (nodemon) and "start" scripts to package.json. Install any missing dependency (cors, cookie-parser, dotenv, express-validator, socket.io) and nodemon as a dev dependency.

Do not implement auth, models, controllers or services.

## Acceptance criteria
1. npm run dev starts without errors (a real MONGO_URI is in the local, uncommitted .env; if no database is reachable, say so and verify everything else you can).
2. GET /api/health returns 200 with the ApiResponse shape.
3. An unknown URL returns the JSON 404 in the shape { success:false, statusCode, message, errors }.
4. Throwing an ApiError in a TEMPORARY test route returns the JSON error shape. Remove the temporary route afterwards and confirm it is gone.
5. No file containing code (other than the files listed above) was overwritten.

## Report extras (in addition to AGENTS.md > Reporting)
- Paste the real output of the health check, the 404 and the temporary-route error.
- State whether package.json has "type": "module" and which Express version is installed.
- List every file under Backend/src with a line count, so the reviewer can see what is still empty.
