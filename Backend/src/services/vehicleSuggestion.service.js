import mongoose from "mongoose"
import { EMERGENCY_STATUS, EMERGENCY_TYPES, VEHICLE_TYPES } from "../constants.js"
import Emergency from "../models/emergency.model.js"
import ApiError from "../utils/ApiError.js"
import { fromGeoPoint } from "../utils/geo.js"
import { findNearestAvailable } from "./vehicle.service.js"
import { getBestRoute } from "./routing.service.js"

export const defaultVehicleTypeForEmergency = (type) => ({
    [EMERGENCY_TYPES.MEDICAL]: VEHICLE_TYPES.AMBULANCE,
    [EMERGENCY_TYPES.ACCIDENT]: VEHICLE_TYPES.AMBULANCE,
    [EMERGENCY_TYPES.FIRE]: VEHICLE_TYPES.FIRE_TRUCK,
    [EMERGENCY_TYPES.RESCUE]: VEHICLE_TYPES.RESCUE
})[type] || VEHICLE_TYPES.AMBULANCE
const straightDistance = (a, b) => {
    const rad = (x) => x * Math.PI / 180
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
    return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)))
}
export function rankVehicleSuggestions(items) {
    return [...items].sort((a, b) => (a.etaToPickupMinutes ?? Infinity) - (b.etaToPickupMinutes ?? Infinity))
}
export async function suggestVehicles({ emergencyId, type, limit = 3 }) {
    if (!mongoose.isValidObjectId(emergencyId)) throw new ApiError(400, "Invalid emergency ID")
    const emergency = await Emergency.findById(emergencyId)
    if (!emergency) throw new ApiError(404, "Emergency not found")
    if (emergency.status !== EMERGENCY_STATUS.PENDING) throw new ApiError(409, "Emergency is not pending")
    const pickup = fromGeoPoint(emergency.pickupLocation.location)
    const vehicleType = type || defaultVehicleTypeForEmergency(emergency.emergencyType)
    const vehicles = await findNearestAvailable({ ...pickup, type: vehicleType, limit: 5, maxDistanceMeters: 30000 })
    const candidates = await Promise.all(vehicles.slice(0, limit).map(async (vehicle) => {
        const base = { vehicle, straightLineMeters: straightDistance(vehicle.currentLocation, pickup) }
        try {
            const route = await getBestRoute(vehicle.currentLocation, pickup)
            if (!route.recommendedRoute) throw new Error("No recommended route")
            return { ...base, etaToPickupMinutes: route.recommendedRoute.adjustedDurationMinutes, routeDistanceKm: route.recommendedRoute.distanceKm, warning: Boolean(route.warning), etaSource: "Estimated (no live traffic)" }
        } catch (error) { return { ...base, etaToPickupMinutes: null, routeDistanceKm: null, warning: false, etaSource: "Estimated (no live traffic)", etaError: error.message } }
    }))
    return { emergencyId: String(emergency._id), suggestions: rankVehicleSuggestions(candidates) }
}
