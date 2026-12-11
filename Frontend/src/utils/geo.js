export const toLeaflet = ([lng, lat]) => [Number(lat), Number(lng)]
export const routeToLatLngs = (geometry) => (geometry?.type === "LineString" && Array.isArray(geometry.coordinates) ? geometry.coordinates.map(toLeaflet) : [])
const roundedPointKey = (point) => point?.map((coordinate) => Number(coordinate).toFixed(5)).join(",") ?? ""
export const mapBoundsKey = (routes, selected) => routes.length
  ? `routes:${JSON.stringify(routes.map((route, index) => {
    const points = routeToLatLngs(route.geometry)
    return [route.routeId ?? route._id ?? index, roundedPointKey(points[0]), roundedPointKey(points.at(-1))]
  }))}`
  : `selected:${JSON.stringify(selected.filter(Boolean).map((point) => roundedPointKey([point.lat, point.lng])))}`
export const formatMinutes = (value) => value == null || !Number.isFinite(Number(value)) ? "Unavailable" : `${Math.round(Number(value))} min`
export const formatDistance = (meters) => meters == null || !Number.isFinite(Number(meters)) ? "Unavailable" : Number(meters) < 1000 ? `${Math.round(Number(meters))} m` : `${(Number(meters) / 1000).toFixed(1)} km`
