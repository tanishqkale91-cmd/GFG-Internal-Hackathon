import axios from "axios"
import { setTimeout as delay } from "node:timers/promises"
import ApiError from "../utils/ApiError.js"
import { createTtlCache } from "../utils/ttlCache.js"

const cache = createTtlCache({ ttlMs: 600000, maxSize: 200 })
let queue = Promise.resolve()
let lastRequestAt = 0
export function normalizeNominatimResult(item = {}) {
    return { displayName: String(item.display_name ?? "").trim(), lat: Number(item.lat), lng: Number(item.lon), type: String(item.type ?? "").trim() }
}
async function queuedRequest(url, params) {
    if (!process.env.NOMINATIM_USER_AGENT?.trim()) throw new ApiError(500, "Geocoding is not configured")
    const task = queue.then(async () => {
        const wait = 1100 - (Date.now() - lastRequestAt)
        if (wait > 0) await delay(wait)
        lastRequestAt = Date.now()
        return axios.get(url, { params, timeout: 5000, headers: { "User-Agent": process.env.NOMINATIM_USER_AGENT } })
    })
    queue = task.catch(() => {})
    try { return (await task).data } catch (error) {
        if (error.code === "ECONNABORTED" || ["ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "EHOSTUNREACH", "ETIMEDOUT"].includes(error.code)) throw new ApiError(504, "Geocoding provider timed out or is unreachable")
        throw new ApiError(502, "Geocoding provider failed")
    }
}
const base = () => (process.env.NOMINATIM_BASE_URL || "https://nominatim.openstreetmap.org").replace(/\/$/, "")
const commonParams = () => ({ format: "jsonv2", countrycodes: process.env.GEOCODE_COUNTRY_CODES || "in", viewbox: process.env.GEOCODE_VIEWBOX || "78.95,21.25,79.25,21.03", bounded: 0 })
export async function searchPlaces(query, limit = 5) {
    const normalized = String(query).trim().toLowerCase()
    const key = `search:${normalized}:${limit}`
    const cached = cache.get(key); if (cached) return cached
    const results = (await queuedRequest(`${base()}/search`, { ...commonParams(), q: String(query).trim(), limit })).map(normalizeNominatimResult)
    const data = { results, attribution: "© OpenStreetMap contributors" }
    cache.set(key, data); return data
}
export async function reverseGeocode(lat, lng) {
    const key = `reverse:${Number(lat).toFixed(5)}:${Number(lng).toFixed(5)}`
    const cached = cache.get(key); if (cached) return cached
    const result = normalizeNominatimResult(await queuedRequest(`${base()}/reverse`, { ...commonParams(), lat, lon: lng }))
    const data = { results: result.displayName ? [result] : [], attribution: "© OpenStreetMap contributors" }
    cache.set(key, data); return data
}
