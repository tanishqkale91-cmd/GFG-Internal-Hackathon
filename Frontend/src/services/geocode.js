import { get } from "./api"
export const searchAddress = (q, limit = 5) => get("/geocode/search", { params: { q, limit } })
export const reverseAddress = (lat, lng) => get("/geocode/reverse", { params: { lat, lng } })
