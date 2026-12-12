import { get } from "./api"
import { filterByCountry, normalizePhotonFeature } from "../utils/geocode"

const photonBase = String(import.meta.env.VITE_PHOTON_URL || "https://photon.komoot.io").trim().replace(/\/+$/, "")
const shouldUseBrowserFallback = (error) => error.status == null || [500, 502, 504].includes(error.status)

async function photonRequest(path, params) {
  const search = new URLSearchParams(params)
  const response = await fetch(`${photonBase}${path}?${search}`)
  if (!response.ok) throw new Error(`Photon request failed (${response.status})`)
  const data = await response.json()
  const results = filterByCountry(data.features || []).map(normalizePhotonFeature)
  return { results, attribution: "© OpenStreetMap contributors", provider: "photon-browser" }
}

async function withBrowserFallback(request, fallback) {
  try {
    return await request()
  } catch (error) {
    if (!shouldUseBrowserFallback(error)) throw error
    try {
      return await fallback()
    } catch {
      throw error
    }
  }
}

export const searchAddress = (q, limit = 5) => withBrowserFallback(
  () => get("/geocode/search", { params: { q, limit } }),
  () => photonRequest("/api", { q, limit: String(limit), lang: "en", lat: "21.1458", lon: "79.0882" }),
)

export const reverseAddress = (lat, lng) => withBrowserFallback(
  () => get("/geocode/reverse", { params: { lat, lng } }),
  () => photonRequest("/reverse", { lat: String(lat), lon: String(lng), lang: "en" }),
)
