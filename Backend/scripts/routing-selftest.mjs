import assert from "node:assert/strict"
import { rankRoutes, getNearestRouteDistance, ROADBLOCK_DELAY_SECONDS } from "../src/services/routing.service.js"
import { advanceAlongPath } from "../src/services/tracking.service.js"
import { ROADBLOCK_CATEGORIES, ROADBLOCK_SEVERITY, TRAFFIC_CONDITIONS } from "../src/constants.js"

const cases = []
const test = (name, fn) => {
    try {
        fn()
        cases.push([name, true])
        console.log(`PASS ${name}`)
    } catch (error) {
        cases.push([name, false])
        console.error(`FAIL ${name}: ${error.message}`)
    }
}
const route = (routeId, y, durationSeconds, distanceMeters = 1000) => ({
    routeId,
    durationSeconds,
    distanceMeters,
    geometry: { type: "LineString", coordinates: [[0, y], [0.01, y]] }
})
const hazard = (severity, lat = 0, lng = 0.005) => ({ severity, category: ROADBLOCK_CATEGORIES.CLOSURE, radiusMeters: 100, location: { lat, lng } })

test("point-to-segment distance is about 50m", () => {
    const distance = getNearestRouteDistance(route(1, 0, 60), { location: { lat: 50 / 111195, lng: 0.005 } })
    assert.ok(Math.abs(distance - 50) <= 3, `distance ${distance}`)
})

test("full closure excludes its route and recommends the slower clear route", () => {
    const result = rankRoutes([route(1, 0, 300), route(2, 0.01, 420)], [hazard(ROADBLOCK_SEVERITY.FULL_CLOSURE)])
    assert.equal(result.recommendedRoute.routeId, 2)
    assert.equal(result.alternatives.length, 1)
    assert.equal(result.alternatives[0].excluded, true)
})

test("heavy traffic makes a slower clear route win adjusted duration", () => {
    const traffic = [{ condition: TRAFFIC_CONDITIONS.HEAVY, radiusMeters: 200, location: { lat: 0, lng: 0.005 } }]
    const result = rankRoutes([route(1, 0, 300), route(2, 0.01, 420)], [], traffic)
    assert.equal(result.recommendedRoute.routeId, 2)
    assert.ok(result.recommendedRoute.adjustedDurationMinutes < result.comparison.find((item) => item.routeId === 1).adjustedDurationMinutes)
})

test("partial roadblock adds exactly the configured delay", () => {
    const base = rankRoutes([route(1, 0, 600)])
    const affected = rankRoutes([route(1, 0, 600)], [hazard(ROADBLOCK_SEVERITY.PARTIAL)])
    const delta = affected.recommendedRoute.adjustedDurationMinutes - base.recommendedRoute.adjustedDurationMinutes
    assert.equal(delta * 60, ROADBLOCK_DELAY_SECONDS.partial)
})

test("all excluded routes warn and put fewer closures first", () => {
    const result = rankRoutes([route(1, 0, 300), route(2, 0.001, 420)], [
        hazard(ROADBLOCK_SEVERITY.FULL_CLOSURE, 0, 0.005),
        hazard(ROADBLOCK_SEVERITY.FULL_CLOSURE, 0, 0.006),
        hazard(ROADBLOCK_SEVERITY.FULL_CLOSURE, 0.001, 0.005)
    ])
    assert.equal(result.warning, true)
    assert.equal(result.recommendedRoute.routeId, 2)
    assert.equal(result.recommendedRoute.nearbyRoadblocks.length, 1)
})

test("advanceAlongPath moves the requested distance and handles exact path end", () => {
    const path = [[0, 0], [0, 0.001]]
    const moved = advanceAlongPath(path, 55.6)
    const movedDistance = 6371000 * 2 * Math.asin(Math.sqrt(Math.sin((moved.position[1] * Math.PI / 180) / 2) ** 2))
    assert.ok(Math.abs(movedDistance - 55.6) < 1, `moved ${movedDistance}m`)
    assert.equal(moved.remainingPath.length, 2)
    const end = advanceAlongPath(path, 200)
    assert.deepEqual(end.position, path[1])
    assert.equal(end.remainingPath.length, 1)
})

const failures = cases.filter(([, passed]) => !passed).length
console.log(`${cases.length - failures}/${cases.length} cases passed`)
if (failures) process.exitCode = 1
