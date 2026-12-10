import axios from "axios"
import { DATA_SOURCES, ROADBLOCK_SEVERITY, TRAFFIC_CONDITIONS } from "../constants.js"
import ApiError from "../utils/ApiError.js"
import { fromGeoPoint } from "../utils/geo.js"
import Roadblock from "../models/roadblock.model.js"
import Traffic from "../models/traffic.model.js"
import { createTtlCache } from "../utils/ttlCache.js"

export const TRAFFIC_FACTORS = Object.freeze({ clear: 1.0, moderate: 1.3, heavy: 1.8 })
export const ROADBLOCK_DELAY_SECONDS = Object.freeze({ partial: 180 })
const DEFAULT_OSRM_TIMEOUT_MS = 15000
const OSRM_BASE_URL = process.env.OSRM_BASE_URL || "https://router.project-osrm.org"
const routeCache = createTtlCache({ ttlMs: Math.max(0, Number(process.env.ROUTE_CACHE_TTL_SECONDS ?? 300)) * 1000, maxSize: 200 })
export const routeCacheKey = (origin, destination) => `${Number(origin.lat).toFixed(5)},${Number(origin.lng).toFixed(5)}:${Number(destination.lat).toFixed(5)},${Number(destination.lng).toFixed(5)}`

const validateLocation = (location, label) => {
    const { lat, lng } = location || {}
    if (typeof lat !== "number" || !Number.isFinite(lat) || lat < -90 || lat > 90 ||
        typeof lng !== "number" || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        throw new ApiError(400, `Invalid ${label} coordinates`)
    }
}

const reportLocation = (report) => {
    const location = report.location
    return location?.type === "Point" ? fromGeoPoint(location) : location
}

const distanceBetween = (a, b) => {
    const radius = 6371000
    const toRad = (value) => value * Math.PI / 180
    const lat1 = toRad(a.lat)
    const lat2 = toRad(b.lat)
    const dLat = lat2 - lat1
    const dLng = toRad(b.lng - a.lng)
    const value = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
    return 2 * radius * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
}

// Minimum local-metre point-to-segment distance over the full OSRM polyline.
export function getNearestRouteDistance(route, report) {
    const coordinates = route.geometry?.coordinates || []
    const point = reportLocation(report)
    if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng) || coordinates.length === 0) return Infinity
    const earthRadius = 6371000
    const toRadians = (degrees) => degrees * Math.PI / 180
    const toLocal = ([lng, lat]) => {
        const meanLatitude = toRadians((point.lat + lat) / 2)
        return {
            x: earthRadius * toRadians(lng - point.lng) * Math.cos(meanLatitude),
            y: earthRadius * toRadians(lat - point.lat)
        }
    }
    const points = coordinates.map(toLocal)
    let minimum = Infinity
    for (const candidate of points) minimum = Math.min(minimum, Math.hypot(candidate.x, candidate.y))
    for (let index = 0; index < points.length - 1; index += 1) {
        const start = points[index]
        const end = points[index + 1]
        const dx = end.x - start.x
        const dy = end.y - start.y
        const lengthSquared = dx * dx + dy * dy
        if (!lengthSquared) continue
        const projection = Math.max(0, Math.min(1, -(start.x * dx + start.y * dy) / lengthSquared))
        minimum = Math.min(minimum, Math.hypot(start.x + projection * dx, start.y + projection * dy))
    }
    return minimum
}

const routeScore = (route, roadblocks, trafficReports) => {
    const nearbyRoadblocks = roadblocks.map((item) => ({
        item,
        distanceMeters: getNearestRouteDistance(route, item)
    })).filter(({ item, distanceMeters }) => distanceMeters <= (item.radiusMeters ?? 100))
    const nearbyTraffic = trafficReports.map((item) => ({
        item,
        distanceMeters: getNearestRouteDistance(route, item)
    })).filter(({ item, distanceMeters }) => distanceMeters <= (item.radiusMeters ?? 200))
    const fullClosures = nearbyRoadblocks.filter(({ item }) => item.severity === ROADBLOCK_SEVERITY.FULL_CLOSURE).length
    const roadblockDelaySeconds = nearbyRoadblocks.reduce((sum, { item }) =>
        sum + (item.severity === ROADBLOCK_SEVERITY.PARTIAL ? ROADBLOCK_DELAY_SECONDS.partial : 0), 0)
    const trafficFactor = nearbyTraffic.reduce((factor, { item }) =>
        Math.max(factor, TRAFFIC_FACTORS[item.condition] || TRAFFIC_FACTORS[TRAFFIC_CONDITIONS.CLEAR]), 1)
    const baseDurationSeconds = route.durationSeconds ?? route.duration ?? 0
    const adjustedDurationSeconds = baseDurationSeconds * trafficFactor + roadblockDelaySeconds
    const distanceMeters = route.distanceMeters ?? route.distance ?? 0
    const conditionLabel = nearbyRoadblocks.length ? "roadblock" :
        (nearbyTraffic.reduce((condition, { item }) =>
            (TRAFFIC_FACTORS[item.condition] || 1) > (TRAFFIC_FACTORS[condition] || 1) ? item.condition : condition,
        TRAFFIC_CONDITIONS.CLEAR))
    return {
        routeId: route.routeId,
        distanceKm: Number((distanceMeters / 1000).toFixed(2)),
        baseDurationMinutes: Number((baseDurationSeconds / 60).toFixed(2)),
        adjustedDurationMinutes: Number((adjustedDurationSeconds / 60).toFixed(2)),
        trafficFactor,
        conditionLabel,
        excluded: fullClosures > 0,
        nearbyRoadblocks: nearbyRoadblocks.map(({ item, distanceMeters }) => ({
            id: String(item._id ?? item.id ?? ""),
            category: item.category,
            severity: item.severity,
            distanceMeters: Number(distanceMeters.toFixed(2)),
            dataSource: item.dataSource || DATA_SOURCES.ADMIN_REPORTED
        })),
        nearbyTraffic: nearbyTraffic.map(({ item, distanceMeters }) => ({
            id: String(item._id ?? item.id ?? ""),
            condition: item.condition,
            roadName: item.roadName,
            distanceMeters: Number(distanceMeters.toFixed(2)),
            dataSource: item.dataSource || DATA_SOURCES.ADMIN_REPORTED
        })),
        geometry: route.geometry,
        etdSource: "Estimated (no live traffic)",
        baseDurationSeconds,
        adjustedDurationSeconds,
        fullClosureCount: fullClosures
    }
}

export function rankRoutes(routes, roadblocks = [], trafficReports = []) {
    const now = Date.now()
    const isActive = (record) => record.active !== false && (!record.expiresAt || new Date(record.expiresAt).getTime() > now)
    const activeRoadblocks = roadblocks.filter(isActive)
    const activeTraffic = trafficReports.filter(isActive)
    const scored = routes.map((route) => routeScore(route, activeRoadblocks, activeTraffic))
    const allExcluded = scored.length > 0 && scored.every((route) => route.excluded)
    const ranked = [...scored]
    ranked.sort((a, b) => (!allExcluded && a.excluded !== b.excluded ? (a.excluded ? 1 : -1) : 0) ||
        (allExcluded ? a.fullClosureCount - b.fullClosureCount : 0) ||
        a.adjustedDurationSeconds - b.adjustedDurationSeconds || a.distanceKm - b.distanceKm)
    const rankedRoutes = ranked.map(({ baseDurationSeconds, adjustedDurationSeconds, fullClosureCount, ...route }) => route)
    const comparison = ranked.map((route) => ({
        routeId: route.routeId,
        distanceKm: route.distanceKm,
        baseDurationMinutes: route.baseDurationMinutes,
        adjustedDurationMinutes: route.adjustedDurationMinutes,
        excluded: route.excluded
    }))
    return {
        totalRoutes: scored.length,
        recommendedRoute: rankedRoutes[0] || null,
        alternatives: rankedRoutes.slice(1),
        comparison,
        recommendationReason: allExcluded
            ? "All routes have full-closure roadblocks; selected the route with the fewest closures, then the lowest adjusted duration."
            : "Selected the available route with the lowest adjusted duration, breaking ties by distance.",
        warning: allExcluded,
        warningMessage: allExcluded ? "Every route has a reported full closure; proceed with caution." : null,
        checked: { roadblocks: activeRoadblocks.length, trafficReports: activeTraffic.length }
    }
}

export async function calculateRoutes(origin, destination) {
    validateLocation(origin, "origin")
    validateLocation(destination, "destination")
    const key = routeCacheKey(origin, destination)
    const cached = routeCache.get(key)
    if (cached) return cached
    const coordinates = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`
    const alternatives = Math.max(1, Number(process.env.OSRM_ALTERNATIVES) || 3)
    const request = (alt) => axios.get(`${OSRM_BASE_URL}/route/v1/driving/${coordinates}`, {
        params: { alternatives: alt, steps: false, geometries: "geojson", overview: "full" }, timeout: DEFAULT_OSRM_TIMEOUT_MS
    })
    try {
        let response
        try { response = await request(alternatives) } catch (error) {
            if (error.response?.status === 400 && error.response?.data?.code === "InvalidQuery") response = await request(true)
            else throw error
        }
        const data = response.data
        if (data?.code === "NoRoute") throw new ApiError(404, "No route found between these locations")
        if (data.code !== "Ok") throw new ApiError(502, "Routing provider returned an error")
        if (!data.routes?.length) throw new ApiError(404, "No route found between these locations")
        return routeCache.set(key, data.routes.map((route, index) => ({ routeId: index + 1, distanceMeters: route.distance, durationSeconds: route.duration, geometry: route.geometry })))
    } catch (error) {
        if (error instanceof ApiError) throw error
        if (error.response?.data?.code === "NoRoute") throw new ApiError(404, "No route found between these locations")
        if (["ECONNABORTED", "ETIMEDOUT", "ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "EHOSTUNREACH", "ENETUNREACH"].includes(error.code)) throw new ApiError(504, "Routing provider timed out or is unreachable")
        throw new ApiError(502, "Routing provider failed")
    }
}

export async function getBestRoute(origin, destination) {
    const routes = await calculateRoutes(origin, destination)
    const now = new Date()
    const activeFilter = { active: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }
    const [roadblocks, trafficReports] = await Promise.all([
        Roadblock.find(activeFilter).lean(),
        Traffic.find(activeFilter).lean()
    ])
    return rankRoutes(routes, roadblocks, trafficReports)
}
