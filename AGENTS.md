# AGENTS.md: PS 04 Intelligent Emergency Route Management System

## Problem
Emergency vehicles lose time to congestion and road closures; the shortest route by distance is not always the fastest. We build a system to: submit/manage emergency requests (Pending -> Assigned -> Completed), choose pickup/destination, compare routes (distance + ETA), report roadblocks, assign vehicles, track vehicles (simulated GPS first). Standard OSRM/ORS give NO live traffic: traffic is simulated or admin-reported and always labelled via a dataSource field.

## Stack (MERN, JavaScript only, no Python)
Backend: Node.js, Express, MongoDB Atlas, Mongoose, express-validator, JWT + bcrypt, Socket.IO. Routing: OSRM/OpenRouteService (backend only). Frontend is built later in Frontend/ and is NOT part of backend tasks.

## Backend layout (Backend/src) and ownership
app.js, index.js, constants.js, db/, middlewares/, utils/, auth, vehicle, emergency = project lead.
routing.service, route.controller, route.routes, roadblock.*, tracking.service, sockets/tracking.socket = Siddhi. Never edit her files (except the explicit stubs a prompt asks for in files that are empty or missing).

## Conventions
- ES modules (import/export). Files named name.type.js.
- Responses: success -> new ApiResponse(statusCode, data, message); errors -> throw new ApiError(statusCode, message, errors). Wrap async handlers in utils/asyncHandler.js.
- Controllers are thin; business logic lives in services. Validation via express-validator + validate.middleware.
- All enums come from constants.js. Never hardcode status/role strings.
- API location format: { lat, lng, address? }. Stored in MongoDB as GeoJSON Point [lng, lat] with a 2dsphere index. Convert only with utils/geo.js (toGeoPoint / fromGeoPoint).
- :id in URLs is the Mongo _id. requestId is a human-readable label (EMG-YYYYMMDD-XXXX).
- Every simulated/admin record carries dataSource (from DATA_SOURCES).
- Config via environment variables only; never commit .env or secrets; no Docker, no Postman.
- Test with curl commands or scripts/smoke.mjs (Node fetch).

## Git
## Git
Work directly on develop. Make small commits with clear messages, run `npm run smoke` and the self-tests before pushing, and push develop only when they pass. main is the stable demo branch: it only receives fast-forward merges from develop. Never force-push, reset or rebase shared history.
## How tasks are given
Each task is a file in prompts/ (for example prompts/01a-foundation.prompt.md). Do exactly what that file says, nothing more. Do not ask questions: if something is ambiguous, pick the most conservative option, continue, and record it in the report under "Deviations and assumptions".

## Reporting (mandatory after every task)
When a task is finished, create reports/<slice-id>.report.md (same slice id as the prompt file, for example reports/01a-foundation.report.md). The reports/ folder is git-ignored: never commit it. The report is read by a reviewer who cannot see your terminal, so it must be complete and honest. Use exactly these sections:

1. Summary: 3 to 5 lines on what was done.
2. Files changed: table with path, action (created / modified / renamed / deleted), one-line purpose.
3. Code: the full final content of every created or modified file, each under its own path heading in a fenced block. If a file is over 250 lines, include its exports/signatures and the 5 most important functions in full, and say it was shortened.
4. Commands run and real output: every install/run/curl command with its actual output (trim only repetitive noise). Never invent output. If a command could not be run, write NOT RUN and why.
5. Acceptance checklist: each acceptance criterion from the prompt marked PASS, FAIL or NOT RUN, with the evidence (command + output) beside it. Never mark PASS without having run it.
6. Dependencies: packages added, with versions.
7. Deviations and assumptions: anything done differently from the prompt, and every assumption you made.
8. Problems found outside scope: bugs, naming issues, risks, missing pieces you noticed but did not fix.
9. Notes for the next slice: anything the next task must know (exports created, env vars added, contracts).