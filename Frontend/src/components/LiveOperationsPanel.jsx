/* oxlint-disable react/set-state-in-effect -- Initial data loading synchronizes the loading indicator from an effect. */
import { useCallback, useEffect, useState } from "react"
import OperationsMap from "./OperationsMap"
import { listVehicles } from "../services/vehicles"
import { activeRoadblocks } from "../services/roadblocks"
import { activeTraffic } from "../services/traffic"
import { subscribe } from "../services/socket"
import { appendTrail, sortVehiclesForFollow } from "../utils/geo"

export default function LiveOperationsPanel({ height = "480px", showLegend = true }) {
  const [vehicles, setVehicles] = useState([])
  const [roadblocks, setRoadblocks] = useState([])
  const [traffic, setTraffic] = useState([])
  const [trails, setTrails] = useState({})
  const [followVehicleId, setFollowVehicleId] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const activeVehicles = vehicles.filter((vehicle) => vehicle.isActive)
  const sortedVehicles = sortVehiclesForFollow(activeVehicles)
  const assignedVehicle = sortedVehicles.find((vehicle) => vehicle.status === "assigned")
  const mapTrails = Object.entries(trails).map(([id, positions]) => ({ id, positions }))

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [vehicleResult, roadblockResult, trafficResult] = await Promise.all([
        listVehicles(), activeRoadblocks(), activeTraffic(),
      ])
      setVehicles(vehicleResult.vehicles || [])
      setRoadblocks(roadblockResult || [])
      setTraffic(trafficResult || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const offLocation = subscribe("vehicle:location", (event) => {
      const id = String(event.vehicleId)
      setVehicles((items) => items.map((vehicle) => String(vehicle._id) === id
        ? { ...vehicle, currentLocation: event.location, lastLocationUpdate: event.timestamp }
        : vehicle))
      if (event.location) setTrails((current) => ({
        ...current,
        [id]: appendTrail(current[id] || [], [Number(event.location.lat), Number(event.location.lng)]),
      }))
    })
    const offRoadblock = subscribe("roadblock:updated", (record) => setRoadblocks((items) => record.active === false
      ? items.filter((item) => String(item._id) !== String(record._id))
      : [record, ...items.filter((item) => String(item._id) !== String(record._id))]))
    const offTraffic = subscribe("traffic:updated", (record) => setTraffic((items) => record.active === false
      ? items.filter((item) => String(item._id) !== String(record._id))
      : [record, ...items.filter((item) => String(item._id) !== String(record._id))]))
    const retry = () => load()
    window.addEventListener("app:socket-reconnect", retry)
    return () => {
      offLocation()
      offRoadblock()
      offTraffic()
      window.removeEventListener("app:socket-reconnect", retry)
    }
  }, [load])

  useEffect(() => {
    if (followVehicleId && !activeVehicles.some((vehicle) => String(vehicle._id) === String(followVehicleId))) {
      setFollowVehicleId("")
    }
  }, [activeVehicles, followVehicleId])

  const follow = useCallback((vehicleId) => setFollowVehicleId(String(vehicleId)), [])
  const stopFollow = useCallback(() => setFollowVehicleId(""), [])

  return <div className="space-y-3">
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex min-w-52 flex-col gap-1 text-sm text-[#A5C1BB]">
        <span>Follow vehicle</span>
        <select aria-label="Follow vehicle" value={followVehicleId} onChange={(event) => setFollowVehicleId(event.target.value)} className="rounded-lg border border-[#28635D] bg-[#092328] px-3 py-2 text-white">
          <option value="">Not following</option>
          {sortedVehicles.map((vehicle) => <option key={vehicle._id} value={vehicle._id}>{vehicle.callSign} · {vehicle.status}</option>)}
        </select>
      </label>
      <button type="button" disabled={!assignedVehicle} title={!assignedVehicle ? "No vehicle is on a mission" : undefined} onClick={() => assignedVehicle && follow(assignedVehicle._id)} className="rounded-lg bg-[#214B48] px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50">Follow active mission</button>
      {followVehicleId && <button type="button" onClick={stopFollow} className="rounded-lg border border-[#28635D] px-4 py-2 text-sm text-[#A5C1BB]">Stop</button>}
    </div>
    {error && <div role="alert" className="rounded-xl border border-red-500/30 p-4 text-red-200">{error}<button type="button" onClick={load} className="ml-3 underline">Retry</button></div>}
    {loading ? <div className="animate-pulse rounded-2xl bg-white/5" style={{ height }} /> : <OperationsMap
      vehicles={activeVehicles}
      roadblocks={roadblocks}
      traffic={traffic}
      height={height}
      followVehicleId={followVehicleId || undefined}
      onFollow={follow}
      onStopFollow={stopFollow}
      trails={mapTrails}
    />}
    {showLegend && <div className="flex flex-wrap gap-4 text-xs text-[#A5C1BB]">
      <span>● Available vehicle</span>
      <span className="text-[#e4776b]">● Assigned vehicle / full closure</span>
      <span className="text-amber-300">● Partial closure / moderate traffic</span>
      <span>Items marked simulated show “Simulated” in their map popup.</span>
    </div>}
  </div>
}
