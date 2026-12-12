export function normalizePhotonFeature(feature = {}) {
  const properties = feature.properties || {}
  const coordinates = feature.geometry?.coordinates || []
  const parts = [
    properties.name,
    [properties.street, properties.housenumber].filter(Boolean).join(" "),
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

export function filterByCountry(features, codes = "in") {
  const allowed = new Set(String(codes || "in").split(",").map((code) => code.trim().toLowerCase()).filter(Boolean))
  return features.filter((feature) => allowed.has(String(feature.properties?.countrycode || "").toLowerCase()))
}
