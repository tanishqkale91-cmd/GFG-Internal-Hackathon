# AGENTS.md: PS 04 Intelligent Emergency Route Management System

## Problem
Emergency vehicles lose time to congestion and road closures; the shortest route by distance is not always the fastest. We build a system to: submit/manage emergency requests (Pending -> Assigned -> Completed), choose pickup/destination, compare routes (distance + ETA), report roadblocks, assign vehicles, track vehicles (simulated GPS first). Standard OSRM/ORS give NO live traffic: traffic is simulated or admin-reported and always labelled via a dataSource field.

## Stack (MERN, JavaScript only, no Python)
Backend: Node.js, Express, MongoDB Atlas, Mongoose, express-validator, JWT + bcrypt, Socket.IO. Routing: OSRM/OpenRouteService (backend only). Frontend is built later in Frontend/ and is NOT part of backend tasks.

## Backend layout (src/) and ownership
app.js, index.js, constants.js, db/, middlewares/, utils/, auth, vehicle, emergency = project lead.
routing.service, route.controller, route.routes, roadblock.*, tracking.service, sockets/tracking.socket = Siddhi. Never edit her files.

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
Branch from develop, one slice per branch, PR into develop. Never push to main/develop.

## Output format for every task
List every file created/changed, the commands to run, and curl examples that prove the acceptance criteria. Do not touch files outside the task scope.