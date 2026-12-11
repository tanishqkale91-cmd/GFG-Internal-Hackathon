import { useEffect, useRef } from "react"
import { MapContainer, TileLayer, Marker, Circle, Polyline, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import { mapBoundsKey, routeToLatLngs } from "../utils/geo"

const makeIcon = (color, label, highlighted = false) => L.divIcon({
  className: "",
  html: `<div style="background:${color};border:${highlighted ? "3px solid #f5d76e" : "2px solid white"};color:#071c20;border-radius:999px;padding:4px 7px;font-weight:700;font-size:11px;box-shadow:0 1px 6px #000">${label}</div>`,
  iconSize: [44, 24],
  iconAnchor: [22, 12],
})
const statusColor = { available: "#68c99a", assigned: "#e4776b", unavailable: "#89969c" }
const trafficColor = { clear: "#68c99a", moderate: "#d9a441", heavy: "#e4776b" }

function FitRouteBounds({ routes, selected, enabled }) {
  const map = useMap()
  const lastAppliedKey = useRef(null)
  useEffect(() => {
    if (!enabled) return
    const routesWithGeometry = routes.filter((route) => route?.geometry)
    const key = mapBoundsKey(routesWithGeometry, selected)
    if (key === lastAppliedKey.current) return
    if (routesWithGeometry.length) {
      const points = routesWithGeometry.flatMap((route) => routeToLatLngs(route.geometry))
      if (!points.length) return
      map.fitBounds(L.latLngBounds(points), { padding: [30, 30] })
      lastAppliedKey.current = key
      return
    }
    const selectedPoints = selected.filter((point) => point && Number.isFinite(Number(point.lat)) && Number.isFinite(Number(point.lng)))
      .map((point) => [Number(point.lat), Number(point.lng)])
    if (selectedPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(selectedPoints), { padding: [30, 30] })
      lastAppliedKey.current = key
    }
  }, [map, routes, selected, enabled])
  return null
}

function FollowVehicle({ vehicles, followVehicleId, onStopFollow }) {
  const map = useMap()
  const lastFollowedId = useRef(null)
  const vehicle = vehicles.find((item) => String(item._id) === String(followVehicleId))
  const lat = vehicle?.currentLocation?.lat
  const lng = vehicle?.currentLocation?.lng

  useEffect(() => {
    if (!followVehicleId) {
      lastFollowedId.current = null
      return
    }
    if (!vehicle?.currentLocation) {
      lastFollowedId.current = null
      onStopFollow?.()
      return
    }
    const id = String(followVehicleId)
    const position = [Number(lat), Number(lng)]
    if (lastFollowedId.current !== id) {
      map.setView(position, Math.max(map.getZoom(), 15), { animate: true })
      lastFollowedId.current = id
      return
    }
    map.panTo(position, { animate: true, duration: 1 })
  }, [map, followVehicleId, vehicle, lat, lng, onStopFollow])

  useEffect(() => {
    if (!onStopFollow) return undefined
    const stopOnDrag = () => onStopFollow()
    map.on("dragstart", stopOnDrag)
    return () => map.off("dragstart", stopOnDrag)
  }, [map, onStopFollow])
  return null
}

export default function OperationsMap({
  vehicles = [], roadblocks = [], traffic = [], routes = [], selected = [],
  height = "480px", followVehicleId, onFollow, onStopFollow, trails = [],
}) {
  const center = [21.1458, 79.0882]
  const followedVehicle = vehicles.find((vehicle) => String(vehicle._id) === String(followVehicleId))
  return <div className="relative rounded-2xl overflow-hidden border border-[#28635D]" style={{ height }}>
    <MapContainer center={center} zoom={13} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
      <FitRouteBounds routes={routes} selected={selected} enabled={!followVehicleId} />
      {followVehicleId && <FollowVehicle vehicles={vehicles} followVehicleId={followVehicleId} onStopFollow={onStopFollow} />}
      <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {trails.map((trail) => {
        const vehicle = vehicles.find((item) => String(item._id) === String(trail.id))
        if (!vehicle || trail.positions.length < 2) return null
        return <Polyline key={`trail-${trail.id}`} positions={trail.positions} pathOptions={{ color: statusColor[vehicle.status] || "#8BBBB2", weight: 3, opacity: 0.5 }} />
      })}
      {vehicles.map((vehicle) => vehicle.currentLocation && <Marker
        key={vehicle._id}
        position={[vehicle.currentLocation.lat, vehicle.currentLocation.lng]}
        icon={makeIcon(statusColor[vehicle.status] || "#8BBBB2", vehicle.callSign, String(vehicle._id) === String(followVehicleId))}
      ><Popup>
        {vehicle.callSign} · {vehicle.status}{vehicle.dataSource === "simulated" ? " · Simulated" : ""}
        {String(vehicle._id) === String(followVehicleId) ? <p className="mt-1">Following</p> : onFollow && <button type="button" className="mt-1 underline" onClick={() => onFollow(vehicle._id)}>Follow this vehicle</button>}
      </Popup></Marker>)}
      {roadblocks.map((roadblock) => roadblock.location && <Circle
        key={roadblock._id}
        center={[roadblock.location.lat, roadblock.location.lng]}
        radius={roadblock.radiusMeters || 100}
        pathOptions={{ color: roadblock.severity === "full_closure" ? "#e4776b" : "#d9a441", fillOpacity: 0.16 }}
      ><Popup>{roadblock.description || roadblock.category}{roadblock.dataSource === "simulated" ? " · Simulated" : ""}</Popup></Circle>)}
      {traffic.map((item) => item.location && <Circle
        key={item._id}
        center={[item.location.lat, item.location.lng]}
        radius={item.radiusMeters || 200}
        pathOptions={{ color: trafficColor[item.condition] || "#8BBBB2", fillOpacity: 0.12 }}
      ><Popup>{item.roadName} · {item.condition}{item.dataSource === "simulated" ? " · Simulated" : ""}</Popup></Circle>)}
      {routes.map((route, index) => <Polyline
        key={route.routeId ?? index}
        positions={routeToLatLngs(route.geometry)}
        pathOptions={{ color: route.excluded ? "#e4776b" : (index === 0 ? "#68c99a" : "#8bbbb2"), weight: index === 0 ? 6 : 4, dashArray: route.excluded ? "8 10" : undefined }}
      />)}
      {selected.filter(Boolean).map((point, index) => <Marker
        key={`selected-${index}`}
        position={[point.lat, point.lng]}
        icon={makeIcon(index ? "#d9a441" : "#68c99a", index ? "DEST" : "PICKUP")}
      />)}
    </MapContainer>
    {followVehicleId && <div className="absolute top-3 left-3 z-[1000] flex items-center gap-3 rounded-lg border border-[#28635D] bg-[#092328]/95 px-3 py-2 text-sm shadow-lg">
      <span>Following {followedVehicle?.callSign || "vehicle"}</span>
      {onStopFollow && <button type="button" onClick={onStopFollow} className="text-[#68C99A] underline">Stop</button>}
    </div>}
  </div>
}
