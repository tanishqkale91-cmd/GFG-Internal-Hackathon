export const toLeaflet = ([lng, lat]) => [Number(lat), Number(lng)]
export const routeToLatLngs = (geometry) => (geometry?.type === "LineString" && Array.isArray(geometry.coordinates) ? geometry.coordinates.map(toLeaflet) : [])
export const formatMinutes = (value) => value == null || !Number.isFinite(Number(value)) ? "Unavailable" : `${Math.round(Number(value))} min`
export const formatDistance = (value) => value == null || !Number.isFinite(Number(value)) ? "Unavailable" : `${Number(value).toFixed(value >= 1000 ? 1 : 0)}${value >= 1000 ? " km" : " m"}`
