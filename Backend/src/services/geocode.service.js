import axios from "axios"
import { setTimeout as delay } from "node:timers/promises"
import ApiError from "../utils/ApiError.js"
import { createTtlCache } from "../utils/ttlCache.js"

const cache = createTtlCache({ ttlMs: 600000, maxSize: 200 })
const queues = {
    nominatim: { pending: Promise.resolve(), lastRequestAt: 0, spacing: 1100 },
    photon: { pending: Promise.resolve(), lastRequestAt: 0, spacing: 600 },
}

export function normalizeNominatimResult(item = {}) {
    return { displayName: String(item.display_name ?? "").trim(), lat: Number(item.lat), lng: Number(item.lon), type: String(item.type ?? "").trim() }
}

const textBody = (body) => {
    if (body == null) return ""
    const text = typeof body === "string" ? body : JSON.stringify(body)
    return String(text).slice(0, 200)
}

const logProviderFailure = (provider, error) => {
    if (provider === "nominatim") {
        console.error("Nominatim request failed:", {
            status: error.response?.status,
            code: error.code,
            body: textBody(error.response?.data),
        })
    } else {
        console.error("Photon request failed:", {
            status: error.response?.status,
            code: error.code,
            body: textBody(error.response?.data),
        })
    }
}

const upstreamStatus = (error) => error.response?.status != null
    ? `HTTP ${error.response.status}`
    : (error.code ? String(error.code) : "unknown error")
const isTimeout = (error) => ["ECONNABORTED", "ETIMEDOUT"].includes(error.code)
const toApiError = (error) => new ApiError(
    isTimeout(error) ? 504 : 502,
    `Geocoding provider failed (${upstreamStatus(error)})`,
)

async function queuedRequest(provider, url, params) {
    if (!process.env.NOMINATIM_USER_AGENT?.trim()) throw new ApiError(500, "Geocoding is not configured")
    const state = queues[provider]
    const task = state.pending.then(async () => {
        const wait = state.spacing - (Date.now() - state.lastRequestAt)
        if (wait > 0) await delay(wait)
        state.lastRequestAt = Date.now()
        return axios.get(url, { params, timeout: 5000, headers: { "User-Agent": process.env.NOMINATIM_USER_AGENT } })
    })
    state.pending = task.catch(() => {})
    try {
        return (await task).data
    } catch (error) {
        logProviderFailure(provider, error)
        throw error
    }
}

const nominatimBase = () => (process.env.NOMINATIM_BASE_URL || "https://nominatim.openstreetmap.org").replace(/\/+$/, "")
const photonBase = () => (process.env.PHOTON_BASE_URL || "https://photon.komoot.io").trim().replace(/\/+$/, "")
const countryCodes = () => process.env.GEOCODE_COUNTRY_CODES || "in"
const commonParams = () => ({ format: "jsonv2", countrycodes: countryCodes(), viewbox: process.env.GEOCODE_VIEWBOX || "78.95,21.25,79.25,21.03", bounded: 0 })
export function normalizePhotonFeature(feature = {}) {
    const properties = feature.properties || {}
    const coordinates = feature.geometry?.coordinates || []
    const parts = [
        properties.name,
        [properties.housenumber, properties.street].filter(Boolean).join(" "),
        properties.district,
        properties.city,
        properties.state,
        properties.country,
    ].map((part) => String(part ?? "").trim()).filter(Boolean)
    const seen = new Set()
    const displayName = parts.filter((part) => {
        const key = part.toLocaleLowerCase()
        if (seen.has(key)) return false
        seen.add(key)
        return true
    }).join(", ")
    return {
        displayName,
        lat: Number(coordinates[1]),
        lng: Number(coordinates[0]),
        type: String(properties.osm_value || properties.type || "").trim(),
    }
}

export function filterByCountry(results, codes = "in") {
    const allowed = new Set(String(codes || "in").split(",").map((code) => code.trim().toLowerCase()).filter(Boolean))
    return results.filter((result) => allowed.has(String(result.properties?.countrycode ?? result.countrycode ?? "").toLowerCase()))
}

export function shouldFallback(error) {
    const status = error?.response?.status ?? error?.status
    return status === 403 || status === 429 || status >= 500
        || ["ECONNABORTED", "ETIMEDOUT", "ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "EHOSTUNREACH"].includes(error?.code)
}

const photonSearch = async (query, limit) => {
    const [lat, lng] = (process.env.GEOCODE_CENTER || "21.1458,79.0882").split(",").map((part) => part.trim())
    const data = await queuedRequest("photon", `${photonBase()}/api`, {
        q: query, limit, lang: "en", lat, lon: lng,
    })
    const results = filterByCountry((data.features || []).map((feature) => ({
        ...normalizePhotonFeature(feature),
        countrycode: feature.properties?.countrycode,
    })), countryCodes()).map(({ countrycode, ...result }) => result)
    return { results, attribution: "© OpenStreetMap contributors", provider: "photon" }
}

const photonReverse = async (lat, lng) => {
    const data = await queuedRequest("photon", `${photonBase()}/reverse`, { lat, lon: lng, lang: "en" })
    const results = filterByCountry((data.features || []).map((feature) => ({
        ...normalizePhotonFeature(feature),
        countrycode: feature.properties?.countrycode,
    })), countryCodes()).map(({ countrycode, ...result }) => result)
    return { results, attribution: "© OpenStreetMap contributors", provider: "photon" }
}

async function withFallback(nominatimRequest, photonRequest) {
    try {
        return await nominatimRequest()
    } catch (nominatimError) {
        if (nominatimError instanceof ApiError) throw nominatimError
        if (!shouldFallback(nominatimError)) throw toApiError(nominatimError)
        try {
            return await photonRequest()
        } catch (photonError) {
            throw toApiError(photonError)
        }
    }
}

export async function searchPlaces(query, limit = 5) {
    const normalized = String(query).trim().toLowerCase()
    const key = `search:${normalized}:${limit}`
    const cached = cache.get(key); if (cached) return cached
    const data = await withFallback(async () => {
        const results = (await queuedRequest("nominatim", `${nominatimBase()}/search`, { ...commonParams(), q: String(query).trim(), limit })).map(normalizeNominatimResult)
        return { results, attribution: "© OpenStreetMap contributors", provider: "nominatim" }
    }, () => photonSearch(String(query).trim(), limit))
    cache.set(key, data); return data
}

export async function reverseGeocode(lat, lng) {
    const key = `reverse:${Number(lat).toFixed(5)}:${Number(lng).toFixed(5)}`
    const cached = cache.get(key); if (cached) return cached
    const data = await withFallback(async () => {
        const result = normalizeNominatimResult(await queuedRequest("nominatim", `${nominatimBase()}/reverse`, { ...commonParams(), lat, lon: lng }))
        return { results: result.displayName ? [result] : [], attribution: "© OpenStreetMap contributors", provider: "nominatim" }
    }, () => photonReverse(lat, lng))
    cache.set(key, data); return data
}
