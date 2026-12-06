# Slice 02a: Emergency Request Management (backend)

- Slice id: 02a-emergency
- Branch: feature/emergency-management
- Depends on: 01a and 01b merged into develop
- Report to write: reports/02a-emergency.report.md (see AGENTS.md > Reporting)

## Task
Implement the Emergency Request Management backend in Backend/src. Do not touch routing, roadblock, tracking or socket files.

1. utils/geo.js: toGeoPoint({lat,lng}) -> GeoJSON Point [lng,lat] (validate ranges); fromGeoPoint(point) -> {lat,lng}.
2. utils/emergencyTransitions.js (pure, no imports from services): ALLOWED = { pending:[assigned], assigned:[completed], completed:[] } using EMERGENCY_STATUS; export assertValidTransition(from,to) throwing ApiError(400).
3. models/emergency.model.js: requestId (unique, auto EMG-YYYYMMDD-XXXX, generated server-side, retry on collision), emergencyType (EMERGENCY_TYPES), priority (PRIORITY_LEVELS, default medium), pickupLocation and destination each { address, location: GeoJSON Point } with 2dsphere indexes, description, status (default pending), assignedVehicleId (ref Vehicle, default null), requestedBy (ref User), dataSource (default user-created), timestamps. Add indexes on status and createdAt. If models/vehicle.model.js is empty, do not create it; reference the model by name only.
4. services/emergency.service.js: createEmergency, listEmergencies (filters status/type/priority, pagination, newest first; requesters see only their own), getEmergencyById, updateEmergencyStatus(id,newStatus). Rules: use assertValidTransition; pending->assigned only if assignedVehicleId is set; assigned->completed must call releaseVehicleForEmergency from services/vehicle.service.js if it exists (guard with a dynamic import in try/catch so it works before the vehicle module is merged). API output maps locations with fromGeoPoint.
5. controllers/emergency.controller.js + routes/emergency.routes.js with express-validator: POST / (any authenticated role), GET / and GET /:id (dispatcher/admin all, requester own), PATCH /:id/status (dispatcher/admin). Validate ObjectId params and enum values. Use verifyJWT and authorizeRoles from 01b.

## Acceptance criteria (curl, real output)
1. Create an emergency; the response shows requestId in EMG-YYYYMMDD-XXXX format and locations as {lat,lng}.
2. List with filters (status, type, priority) and pagination.
3. Get by id.
4. Valid transition passes; an invalid one (completed -> pending) returns 400.
5. pending -> assigned without an assignedVehicleId returns 400.
6. Bad coordinates return 400.
7. A requester cannot read another user's request (403).
8. Data persists (shown by a second GET after restarting the server).

## Report extras
- Show the stored MongoDB document for one emergency (from mongosh or a script) next to its API response to prove the GeoJSON conversion.
- Describe exactly how the vehicle release guard works.
