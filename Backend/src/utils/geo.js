import ApiError from "./ApiError.js"

const validateCoordinates = (lat, lng) => {
    const errors = []
    if (typeof lat !== "number" || !Number.isFinite(lat) || lat < -90 || lat > 90) {
        errors.push({ field: "lat", message: "Latitude must be a number between -90 and 90" })
    }
    if (typeof lng !== "number" || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        errors.push({ field: "lng", message: "Longitude must be a number between -180 and 180" })
    }
    if (errors.length) throw new ApiError(400, "Invalid coordinates", errors)
}

export const toGeoPoint = ({ lat, lng } = {}) => {
    validateCoordinates(lat, lng)
    return { type: "Point", coordinates: [lng, lat] }
}

export const fromGeoPoint = (point) => {
    if (
        !point || point.type !== "Point" || !Array.isArray(point.coordinates) ||
        point.coordinates.length !== 2
    ) {
        throw new ApiError(400, "Invalid GeoJSON point")
    }

    const [lng, lat] = point.coordinates
    validateCoordinates(lat, lng)
    return { lat, lng }
}
