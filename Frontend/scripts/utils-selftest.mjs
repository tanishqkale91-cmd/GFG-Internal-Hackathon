import assert from "node:assert/strict"
import { toLeaflet, routeToLatLngs, formatDistance, formatMinutes } from "../src/utils/geo.js"
import { ROLES, canAccess, navItemsForRole } from "../src/utils/roles.js"
const cases = [
  ["coordinate flipping", () => assert.deepEqual(toLeaflet([79.0882, 21.1458]), [21.1458, 79.0882])],
  ["LineString route conversion", () => assert.deepEqual(routeToLatLngs({ type: "LineString", coordinates: [[79,21],[80,22]] }), [[21,79],[22,80]])],
  ["distance below one kilometer", () => assert.equal(formatDistance(850), "850 m")],
  ["distance in kilometers", () => assert.equal(formatDistance(2500), "2.5 km")],
  ["unavailable distance", () => assert.equal(formatDistance(null), "Unavailable")],
  ["unavailable minutes", () => assert.equal(formatMinutes(null), "Unavailable")],
  ["rounded minutes", () => assert.equal(formatMinutes(12.4), "12 min")],
  ["role access rules", () => { assert.equal(canAccess(ROLES.REQUESTER,"dispatch"),false); assert.equal(canAccess(ROLES.DISPATCHER,"dispatch"),true); assert.equal(canAccess(ROLES.ADMIN,"dispatch"),true) }],
  ["roadblock management is admin only", () => { assert.equal(canAccess(ROLES.REQUESTER,"roadblockManagement"),false); assert.equal(canAccess(ROLES.DISPATCHER,"roadblockManagement"),false); assert.equal(canAccess(ROLES.ADMIN,"roadblockManagement"),true) }],
  ["user page is admin only", () => { assert.equal(canAccess(ROLES.REQUESTER,"users"),false); assert.equal(canAccess(ROLES.DISPATCHER,"users"),false); assert.equal(canAccess(ROLES.ADMIN,"users"),true) }],
  ["requester navigation excludes staff tools", () => { const labels=navItemsForRole(ROLES.REQUESTER).map(x=>x.label); for(const label of ["Fleet","Dispatch Center","Roadblocks","Users"]) assert.equal(labels.includes(label),false) }]
]
let failures=0
for(const [name,run] of cases){try{run();console.log(`PASS ${name}`)}catch(error){failures++;console.log(`FAIL ${name}: ${error.message}`)}}
if(failures)process.exitCode=1
