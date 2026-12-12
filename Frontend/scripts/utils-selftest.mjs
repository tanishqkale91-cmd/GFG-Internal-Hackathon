import assert from "node:assert/strict"
import { toLeaflet, routeToLatLngs, mapBoundsKey, appendTrail, sortVehiclesForFollow, formatDistance, formatMinutes } from "../src/utils/geo.js"
import { ROLES, canAccess, navItemsForRole } from "../src/utils/roles.js"
import { filterByCountry, normalizePhotonFeature } from "../src/utils/geocode.js"
const cases = [
  ["coordinate flipping", () => assert.deepEqual(toLeaflet([79.0882, 21.1458]), [21.1458, 79.0882])],
  ["LineString route conversion", () => assert.deepEqual(routeToLatLngs({ type: "LineString", coordinates: [[79,21],[80,22]] }), [[21,79],[22,80]])],
  ["route bounds key rounds endpoints to five decimals", () => { const route={routeId:"route-a",geometry:{type:"LineString",coordinates:[[79.123456,21.123456],[80.123456,22.123456]]}}; const sameRoundedRoute={...route,geometry:{...route.geometry,coordinates:[[79.123457,21.123457],[80.123457,22.123457]]}}; assert.equal(mapBoundsKey([route],[]),mapBoundsKey([sameRoundedRoute],[])) }],
  ["route bounds key changes with route id or endpoint", () => { const route={routeId:"route-a",geometry:{type:"LineString",coordinates:[[79,21],[80,22]]}}; assert.notEqual(mapBoundsKey([route],[]),mapBoundsKey([{...route,routeId:"route-b"}],[])); assert.notEqual(mapBoundsKey([route],[]),mapBoundsKey([{...route,geometry:{...route.geometry,coordinates:[[79,21],[80.001,22]]}}],[])) }],
  ["selected bounds key rounds selected points", () => assert.equal(mapBoundsKey([],[{lat:21.123456,lng:79.123456}]),mapBoundsKey([],[{lat:21.123457,lng:79.123457}]))],
  ["trail is capped at sixty points", () => { const trail=Array.from({length:70},(_,index)=>[index,index]); const result=appendTrail(trail,[70,70]); assert.equal(result.length,60); assert.deepEqual(result[0],[11,11]); assert.deepEqual(result.at(-1),[70,70]); assert.equal(trail.length,70) }],
  ["trail skips duplicate last point at five decimals", () => { const trail=[[21.123456,79.123456]]; const result=appendTrail(trail,[21.123457,79.123457]); assert.deepEqual(result,trail); assert.notEqual(result,trail) }],
  ["assigned vehicles sort first without mutating input", () => { const vehicles=[{callSign:"Zulu",status:"available"},{callSign:"Bravo",status:"assigned"},{callSign:"Alpha",status:"available"},{callSign:"Able",status:"assigned"}]; const result=sortVehiclesForFollow(vehicles); assert.deepEqual(result.map(vehicle=>vehicle.callSign),["Able","Bravo","Alpha","Zulu"]); assert.deepEqual(vehicles.map(vehicle=>vehicle.callSign),["Zulu","Bravo","Alpha","Able"]) }],
  ["distance below one kilometer", () => assert.equal(formatDistance(850), "850 m")],
  ["distance in kilometers", () => assert.equal(formatDistance(2500), "2.5 km")],
  ["unavailable distance", () => assert.equal(formatDistance(null), "Unavailable")],
  ["unavailable minutes", () => assert.equal(formatMinutes(null), "Unavailable")],
  ["rounded minutes", () => assert.equal(formatMinutes(12.4), "12 min")],
  ["Photon feature normalization composes coordinates and de-duplicates address parts", () => assert.deepEqual(normalizePhotonFeature({geometry:{coordinates:[79.1,21.2]},properties:{name:"Civil Hospital",street:"Station Road",housenumber:"12",district:"Nagpur",city:"nagpur",state:"Maharashtra",country:"India",osm_value:"hospital"}}),{displayName:"Civil Hospital, Station Road 12, Nagpur, Maharashtra, India",lat:21.2,lng:79.1,type:"hospital"})],
  ["Photon country filtering keeps India features case insensitively", () => assert.deepEqual(filterByCountry([{properties:{countrycode:"IN"}},{properties:{countrycode:"de"}}]),[{properties:{countrycode:"IN"}}])],
  ["role access rules", () => { assert.equal(canAccess(ROLES.REQUESTER,"dispatch"),false); assert.equal(canAccess(ROLES.DISPATCHER,"dispatch"),true); assert.equal(canAccess(ROLES.ADMIN,"dispatch"),true) }],
  ["roadblock management is admin only", () => { assert.equal(canAccess(ROLES.REQUESTER,"roadblockManagement"),false); assert.equal(canAccess(ROLES.DISPATCHER,"roadblockManagement"),false); assert.equal(canAccess(ROLES.ADMIN,"roadblockManagement"),true) }],
  ["user page is admin only", () => { assert.equal(canAccess(ROLES.REQUESTER,"users"),false); assert.equal(canAccess(ROLES.DISPATCHER,"users"),false); assert.equal(canAccess(ROLES.ADMIN,"users"),true) }],
  ["requester navigation excludes staff tools", () => { const labels=navItemsForRole(ROLES.REQUESTER).map(x=>x.label); for(const label of ["Fleet","Dispatch Center","Roadblocks","Users"]) assert.equal(labels.includes(label),false) }]
]
let failures=0
for(const [name,run] of cases){try{run();console.log(`PASS ${name}`)}catch(error){failures++;console.log(`FAIL ${name}: ${error.message}`)}}
if(failures)process.exitCode=1
