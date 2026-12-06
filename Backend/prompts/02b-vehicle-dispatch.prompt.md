# Slice 02b: Vehicles and assignment

- Slice id: 02b-vehicle-dispatch
- Branch: feature/vehicle-dispatch
- Depends on: 02a merged into develop
- Report to write: reports/02b-vehicle-dispatch.report.md (see AGENTS.md > Reporting)

## Task
Implement vehicle management and assignment in Backend/src. Do not touch routing, roadblock, tracking or socket files.

1. models/vehicle.model.js: callSign (unique), type (VEHICLE_TYPES), status (VEHICLE_STATUS, default available), currentLocation GeoJSON Point + 2dsphere index, lastLocationUpdate, currentEmergencyId (default null), dataSource (default simulated), isActive.
2. services/vehicle.service.js: createVehicle, listVehicles (filter by type/status; output via fromGeoPoint), updateVehicle, updateVehicleLocation(id,{lat,lng}) (exported for the tracking service owned by Siddhi), findNearestAvailable({lat,lng,type,limit}) using $near, assignVehicle(emergencyId, vehicleId), releaseVehicleForEmergency(emergencyId).
   assignVehicle must be atomic: findOneAndUpdate the vehicle where status=available to assigned (set currentEmergencyId); then set emergency.assignedVehicleId and status assigned using assertValidTransition from utils/emergencyTransitions.js; if the second step fails, roll the vehicle back to available. Reject with 409 if the vehicle is not available or the emergency is not pending. Do NOT import emergency.service.js (avoid circular imports); use the Emergency model.
3. controllers/vehicle.controller.js + routes/vehicle.routes.js with express-validator: GET / (dispatcher/admin), GET /nearest?lat&lng&type, POST / and PATCH /:id (admin), POST /assign body { emergencyId, vehicleId } (dispatcher/admin). Define /nearest before any /:id route.
4. scripts/seedVehicles.js: 8 simulated vehicles (mix of ambulance, fire_truck, rescue) scattered around Nagpur (21.1458, 79.0882), dataSource simulated, idempotent by callSign. Add npm script "seed:vehicles".

## Acceptance criteria (curl, real output)
1. Create a vehicle; list vehicles.
2. Assign a vehicle to a pending emergency: the vehicle becomes assigned and the emergency becomes assigned with assignedVehicleId set.
3. Assigning the same vehicle twice returns 409.
4. Assigning to an emergency that is not pending returns 409.
5. PATCH the emergency to completed frees the vehicle (status available, currentEmergencyId null).
6. /nearest returns results sorted by distance.
7. seed:vehicles run twice creates no duplicates.

## Report extras
- Explain the rollback path in assignVehicle and how you tested it (or say it was not tested).
- List the exports of vehicle.service.js, so the tracking service owner knows what to call.
