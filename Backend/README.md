# Intelligent Emergency Route Management Backend

Express 5 and MongoDB/Mongoose API for emergency requests, dispatch, route comparison, roadblocks, traffic reports, and simulated vehicle tracking.

## Setup

1. `cd Backend && npm install`
2. Copy `.env.example` to `.env` and replace the placeholder MongoDB URI, JWT secret, seed credentials, and contact email. Keep `.env` private.
3. Start MongoDB Atlas access for the machine running the API.
4. Run `npm run seed:users`, `npm run seed:vehicles`, then `npm run dev`.

The API defaults to `http://localhost:8000`. Use `Authorization: Bearer <accessToken>` for authenticated requests; login also sets an HTTP-only cookie.

## Environment

| Variable | Default / purpose |
| --- | --- |
| PORT | `8000` |
| MONGO_URI | MongoDB connection string (required) |
| CORS_ORIGIN | comma-separated browser origins |
| NODE_ENV | `development` |
| JWT_ACCESS_SECRET | signing secret (required) |
| JWT_ACCESS_EXPIRY | `15m` |
| OSRM_BASE_URL | public OSRM endpoint |
| OSRM_ALTERNATIVES | `3` alternatives requested |
| ROUTE_CACHE_TTL_SECONDS | `300`; `0` disables route cache |
| NOMINATIM_BASE_URL | public Nominatim endpoint |
| NOMINATIM_USER_AGENT | identifying user agent with contact information (required for geocoding) |
| PHOTON_BASE_URL | `https://photon.komoot.io` fallback geocoder |
| GEOCODE_CENTER | `21.1458,79.0882` search bias (`lat,lng`) |
| GEOCODE_COUNTRY_CODES | `in` |
| GEOCODE_VIEWBOX | `78.95,21.25,79.25,21.03` bias bounds |
| SIM_AUTO_START | `false`; start simulation after dispatch |
| SIM_AUTO_COMPLETE | `false`; complete emergency at arrival |
| SIM_TICK_MS | `2000` |
| SIM_SPEED_KMH | `50` |
| SEED_DEMO_REQUESTER_EMAIL / PASSWORD | demo requester credentials |
| RATE_LIMIT_WINDOW_MINUTES | `15` |
| RATE_LIMIT_AUTH_MAX | `100` auth requests per window |
| RATE_LIMIT_DISABLED | `false` |
| SEED_ADMIN_EMAIL / PASSWORD; SEED_DISPATCHER_EMAIL / PASSWORD | initial staff accounts |

## Scripts

`npm run dev`, `npm start`, `npm run seed:users`, `npm run seed:vehicles`, `npm run seed:demo`, `npm run reset:demo`, `npm run demo:flood`, `npm run demo:clear`, `npm run smoke`, `npm run test:routing`, `npm run test:features`.

## Endpoints and roles

| Method and path | Access | Purpose |
| --- | --- | --- |
| GET `/api/health` | public | health response |
| POST `/api/auth/register`, POST `/api/auth/login` | public, rate limited | account and token |
| GET `/api/auth/me`, POST `/api/auth/logout` | authenticated | session |
| GET `/api/geocode/search?q=&limit=` and `/api/geocode/reverse?lat=&lng=` | any authenticated role, 20/min/user | Nominatim lookup |
| POST/GET `/api/emergencies`, GET `/api/emergencies/:id` | authenticated; requester sees own records | create/read requests |
| PATCH `/api/emergencies/:id/status`, GET `/api/emergencies/stats` | dispatcher/admin | lifecycle and aggregate stats |
| GET `/api/vehicles`, `/nearest`, `/suggestions` | dispatcher/admin | inventory, proximity and ETA suggestions |
| POST `/api/vehicles/assign` | dispatcher/admin | assign vehicle |
| POST/PATCH `/api/vehicles` | admin | manage fleet |
| `/api/routes` | authenticated according to route middleware | route comparison |
| `/api/roadblocks`, `/api/traffic` | route-specific authenticated roles | hazard reporting and review |
| `/api/tracking` | dispatcher/admin | simulation controls |

Emergency list accepts `sort=newest` or `sort=priority`. Suggestions accept `emergencyId`, optional `type`, and `limit` 1–5.

## Socket.IO events

Clients join `staff` for staff updates and `user:<requesterId>` for their own updates. Events include `emergency:created` and `emergency:statusChanged` with `{ emergency }`; `vehicle:assigned` with `{ emergency, vehicle }`; `vehicle:location` with `{ vehicleId, emergencyId, location, timestamp, dataSource }`; and `vehicle:arrived` with `{ vehicleId, emergencyId, timestamp, dataSource }`. Roadblock and traffic updates are broadcast as `roadblock:updated` / `traffic:updated`.

## Demo flow

Set demo requester credentials in `.env`, then run `npm run seed:users`, `npm run seed:vehicles`, `npm run seed:demo`, `npm run dev`. Log in as dispatcher, list emergencies with `sort=priority`, request vehicle suggestions, and assign one. Start simulation from the tracking endpoint or set `SIM_AUTO_START=true`. Run `npm run demo:flood` to add a closure at the recommended demo route (fallback coordinate is reported if OSRM is unavailable), compare routes, then `npm run demo:clear`. `npm run reset:demo` removes tagged demo data and smoke-prefixed users/emergencies and releases vehicles; run `npm run seed:vehicles` to restore fleet starting positions. Demo commands refuse to run in production.

## Limitations

OSRM and Nominatim are external providers. Routes and ETA do not use live traffic; ETA is an estimate. Vehicle movement is simulated. Traffic and roadblock data is user/admin reported or simulated and labelled with `dataSource`. Geocoding uses Nominatim with a Photon fallback; both are free public services with usage limits.
