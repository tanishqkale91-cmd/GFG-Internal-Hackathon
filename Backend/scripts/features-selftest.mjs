import assert from "node:assert/strict"
import { createTtlCache } from "../src/utils/ttlCache.js"
import { filterByCountry, normalizeNominatimResult, normalizePhotonFeature, shouldFallback } from "../src/services/geocode.service.js"
import { rankVehicleSuggestions, defaultVehicleTypeForEmergency } from "../src/services/vehicleSuggestion.service.js"
import { getPriorityRank } from "../src/utils/priority.js"
import { routeCacheKey } from "../src/services/routing.service.js"
import { EMERGENCY_TYPES, PRIORITY_LEVELS, VEHICLE_TYPES } from "../src/constants.js"
const cases = [
 ["TTL cache expires and enforces max size", () => { let now=0; const c=createTtlCache({ttlMs:10,maxSize:1,now:()=>now}); c.set("a",1); assert.equal(c.get("a"),1); c.set("b",2); assert.equal(c.get("a"),undefined); now=11; assert.equal(c.get("b"),undefined) }],
 ["Nominatim normalization trims and converts coordinates", () => assert.deepEqual(normalizeNominatimResult({display_name:"  Place ",lat:"21.1",lon:"79.2",type:" city "}),{displayName:"Place",lat:21.1,lng:79.2,type:"city"})],
 ["Photon normalization composes and de-duplicates address parts", () => assert.deepEqual(normalizePhotonFeature({geometry:{coordinates:[79.1,21.2]},properties:{name:"Civil Hospital",street:"Station Road",housenumber:"12",district:"Nagpur",city:"nagpur",state:"Maharashtra",country:"India",osm_value:"hospital"}}),{displayName:"Civil Hospital, Station Road 12, Nagpur, Maharashtra, India",lat:21.2,lng:79.1,type:"hospital"})],
 ["Photon country filter is case insensitive", () => assert.deepEqual(filterByCountry([{properties:{countrycode:"IN"}},{properties:{countrycode:"de"}},{properties:{countrycode:"in"}}],"in,gb"),[{properties:{countrycode:"IN"}},{properties:{countrycode:"in"}}])],
 ["Fallback is used for 403, 429, 500 and timeouts, not 400 or 404", () => { for(const error of [{response:{status:403}},{response:{status:429}},{response:{status:500}},{code:"ETIMEDOUT"}]) assert.equal(shouldFallback(error),true); for(const error of [{response:{status:400}},{response:{status:404}},{response:{status:401}}]) assert.equal(shouldFallback(error),false) }],
 ["Vehicle suggestions rank ETA and put null last", () => assert.deepEqual(rankVehicleSuggestions([{etaToPickupMinutes:null,id:3},{etaToPickupMinutes:4,id:2},{etaToPickupMinutes:2,id:1}]).map(x=>x.id),[1,2,3])],
 ["Emergency type maps to vehicle type", () => { assert.equal(defaultVehicleTypeForEmergency(EMERGENCY_TYPES.MEDICAL),VEHICLE_TYPES.AMBULANCE); assert.equal(defaultVehicleTypeForEmergency(EMERGENCY_TYPES.FIRE),VEHICLE_TYPES.FIRE_TRUCK); assert.equal(defaultVehicleTypeForEmergency(EMERGENCY_TYPES.RESCUE),VEHICLE_TYPES.RESCUE) }],
 ["Priority rank orders critical above high medium low", () => assert.deepEqual([PRIORITY_LEVELS.CRITICAL,PRIORITY_LEVELS.HIGH,PRIORITY_LEVELS.MEDIUM,PRIORITY_LEVELS.LOW].map(getPriorityRank),[0,1,2,3])],
 ["Route cache key rounds to five decimals", () => assert.equal(routeCacheKey({lat:21.123456,lng:79.987654},{lat:20.111119,lng:78.999999}),"21.12346,79.98765:20.11112,79.00000")]
]
let failed=0
for (const [name,test] of cases) { try { test(); console.log(`PASS ${name}`) } catch (error) { failed++; console.log(`FAIL ${name}: ${error.message}`) } }
if (failed) process.exitCode=1
