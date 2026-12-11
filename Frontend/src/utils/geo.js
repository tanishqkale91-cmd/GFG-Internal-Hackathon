export const toLeaflet = ([lng, lat]) => [Number(lat), Number(lng)]
export const routeToLatLngs = (geometry) => (geometry?.type === "LineString" && Array.isArray(geometry.coordinates) ? geometry.coordinates.map(toLeaflet) : [])
export const formatMinutes = (value) => value == null || !Number.isFinite(Number(value)) ? "Unavailable" : `${Math.round(Number(value))} min`
export const formatDistance = (meters) => meters == null || !Number.isFinite(Number(meters)) ? "Unavailable" : Number(meters) < 1000 ? `${Math.round(Number(meters))} m` : `${(Number(meters) / 1000).toFixed(1)} km`
