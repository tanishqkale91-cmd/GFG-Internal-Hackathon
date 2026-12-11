/* oxlint-disable react/set-state-in-effect -- Initial data loading synchronizes the loading indicator from an effect. */
import { useCallback, useEffect, useState } from "react"
import { toast } from "react-hot-toast"
import OperationsMap from "../components/OperationsMap"
import { listEmergencies, changeEmergencyStatus } from "../services/emergencies"
import { vehicleSuggestions, assignVehicle, listVehicles } from "../services/vehicles"
import { compareRoutes } from "../services/routes"
import { activeRoadblocks } from "../services/roadblocks"
import { activeTraffic } from "../services/traffic"
import { startTracking, stopTracking } from "../services/tracking"
import { subscribe } from "../services/socket"
import { formatDistance, formatMinutes } from "../utils/geo"

const card = "glass-panel rounded-2xl border border-[#28635D] p-5"

function LegendItem({ color, label, simulated, dashed = false }) {
  return <span className="inline-flex items-center gap-2 whitespace-nowrap">
    <span className={`inline-block w-5 ${dashed ? `border-t-2 border-dashed ${color}` : `h-3 rounded-full ${color}`}`} />
    {label}
    {simulated && <span className="rounded bg-amber-300/15 px-1.5 py-0.5 text-[10px] text-amber-200">Simulated</span>}
  </span>
}

export default function Dispatch() {
  const [activeTab, setActiveTab] = useState("pending")
  const [emergencies, setEmergencies] = useState([])
  const [selected, setSelected] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [routes, setRoutes] = useState([])
  const [routeResult, setRouteResult] = useState(null)
  const [roadblocks, setRoadblocks] = useState([])
  const [traffic, setTraffic] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const result = await listEmergencies({
        status: activeTab === "pending" ? "pending" : "assigned",
        sort: activeTab === "pending" ? "priority" : "newest",
        limit: 100,
      })
      setEmergencies(result.emergencies || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [activeTab])

  useEffect(() => {
    load()
    const events = ["emergency:created", "emergency:statusChanged", "vehicle:assigned"]
    const offs = events.map((eventName) => subscribe(eventName, load))
    const retry = () => load()
    window.addEventListener("app:socket-reconnect", retry)
    return () => {
      offs.forEach((off) => off())
      window.removeEventListener("app:socket-reconnect", retry)
    }
  }, [load])

  useEffect(() => {
    let current = true
    listVehicles().then((result) => {
      if (current) setVehicles(result.vehicles || [])
    }).catch(() => {})
    return () => { current = false }
  }, [])

  useEffect(() => {
    const updateRoadblocks = (record) => setRoadblocks((items) => record.active === false
      ? items.filter((item) => String(item._id) !== String(record._id))
      : [record, ...items.filter((item) => String(item._id) !== String(record._id))])
    const updateTraffic = (record) => setTraffic((items) => record.active === false
      ? items.filter((item) => String(item._id) !== String(record._id))
      : [record, ...items.filter((item) => String(item._id) !== String(record._id))])
    const offRoadblock = subscribe("roadblock:updated", updateRoadblocks)
    const offTraffic = subscribe("traffic:updated", updateTraffic)
    return () => { offRoadblock(); offTraffic() }
  }, [])

  const clearComparison = () => {
    setRoutes([])
    setRouteResult(null)
  }

  const choose = async (emergency) => {
    setSelected(emergency)
    setSuggestions([])
    clearComparison()
    if (emergency.status !== "pending") return
    try {
      const result = await vehicleSuggestions({ emergencyId: emergency._id, limit: 5 })
      setSuggestions(result.suggestions || [])
    } catch (err) {
      setError(err.message)
    }
  }

  const changeTab = (tab) => {
    setActiveTab(tab)
    setSelected(null)
    setSuggestions([])
    clearComparison()
  }

  const assign = async (vehicle) => {
    if (!selected) return
    setBusy(true)
    setError("")
    try {
      const result = await assignVehicle({ emergencyId: selected._id, vehicleId: vehicle._id })
      setSelected(result.emergency)
      setSuggestions([])
      setActiveTab("assigned")
      toast.success(`Assigned ${vehicle.callSign}`)
    } catch (err) {
      setError(err.message)
      if (err.status === 409) {
        await load()
        if (selected) await choose(selected)
      }
    } finally {
      setBusy(false)
    }
  }

  const compare = async () => {
    if (!selected) return
    setError("")
    try {
      const [result, roadblockResult, trafficResult] = await Promise.all([
        compareRoutes(selected.pickupLocation.location, selected.destination.location),
        activeRoadblocks(),
        activeTraffic(),
      ])
      setRouteResult(result)
      setRoutes([result.recommendedRoute, ...(result.alternatives || [])].filter(Boolean))
      setRoadblocks(Array.isArray(roadblockResult) ? roadblockResult : roadblockResult.roadblocks || [])
      setTraffic(Array.isArray(trafficResult) ? trafficResult : trafficResult.traffic || [])
    } catch (err) {
      setError(err.message)
    }
  }

  const tracking = async (action) => {
    setBusy(true)
    try {
      await (action === "start" ? startTracking(selected._id) : stopTracking(selected._id))
      toast.success(action === "start" ? "Tracking simulation started" : "Tracking simulation stopped")
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const complete = async () => {
    setBusy(true)
    try {
      await changeEmergencyStatus(selected._id, "completed")
      setSelected(null)
      clearComparison()
      setSuggestions([])
      toast.success("Emergency completed")
      await load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const assignedVehicleId = selected?.assignedVehicleId?._id ?? selected?.assignedVehicleId
  const assignedVehicle = vehicles.find((vehicle) => String(vehicle._id) === String(assignedVehicleId))
  const simulatedRoadblock = (severity) => roadblocks.some((item) => item.severity === severity && item.dataSource === "simulated")
  const simulatedTraffic = (condition) => traffic.some((item) => item.condition === condition && item.dataSource === "simulated")

  return <div className="space-y-6">
    <div>
      <p className="text-[#8BBBB2] text-xs tracking-[.25em]">STAFF WORKSPACE</p>
      <h1 className="text-3xl font-bold mt-2">Dispatch Center</h1>
      <p className="text-[#A5C1BB] mt-2">Review priority requests, assign a vehicle, and compare route options.</p>
    </div>
    {error && <div role="alert" className="rounded-xl border border-red-500/30 p-4 text-red-200">{error}<button onClick={load} className="ml-3 underline">Refresh</button></div>}

    <div className="grid xl:grid-cols-[.8fr_1.2fr] gap-5">
      <section className={card}>
        <div className="flex gap-2 border-b border-white/10 pb-3">
          {["pending", "assigned"].map((tab) => <button key={tab} onClick={() => changeTab(tab)} className={`rounded-lg px-4 py-2 capitalize ${activeTab === tab ? "bg-[#214B48] text-white" : "text-[#A5C1BB] hover:bg-white/5"}`}>{tab === "pending" ? "Pending" : "Assigned"}</button>)}
        </div>
        <h2 className="font-semibold mt-4">{activeTab === "pending" ? "Pending emergencies · priority order" : "Assigned emergencies · newest first"}</h2>
        {loading ? <p className="py-6 text-[#A5C1BB]">Loading emergencies…</p> : emergencies.length === 0 ? <p className="py-6 text-[#A5C1BB]">No {activeTab} emergencies.</p> : <div className="mt-3 divide-y divide-white/10">{emergencies.map((emergency) => <button key={emergency._id} onClick={() => choose(emergency)} className={`block w-full text-left py-4 px-2 rounded ${selected?._id === emergency._id ? "bg-[#214B48]" : "hover:bg-white/5"}`}><div className="flex justify-between gap-2"><strong>{emergency.requestId}</strong><span className="capitalize text-amber-300">{emergency.priority}</span></div><p className="text-sm text-[#A5C1BB] capitalize">{emergency.emergencyType} · {emergency.pickupLocation?.address || "Pickup"}</p></button>)}</div>}
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className="font-semibold">{selected?.status === "assigned" ? "Assigned vehicle" : "Vehicle suggestions"}</h2>
        {!selected ? <p className="text-[#A5C1BB]">Select a pending emergency to find nearby vehicles.</p> : selected.status === "assigned" ? <div className="rounded-xl bg-[#10383A] border border-[#28635D] p-4"><strong>{assignedVehicle?.callSign || "Assigned vehicle"}</strong>{assignedVehicle && <p className="text-sm text-[#A5C1BB] capitalize">{assignedVehicle.type}</p>}</div> : suggestions.length === 0 ? <p className="text-[#A5C1BB]">No routeable vehicles found for this request.</p> : <div className="space-y-3">{suggestions.map((suggestion) => <div key={suggestion.vehicle._id} className="rounded-xl bg-[#10383A] border border-[#28635D] p-4 flex flex-wrap justify-between gap-3"><div><strong>{suggestion.vehicle.callSign}</strong><p className="text-sm text-[#A5C1BB] capitalize">{suggestion.vehicle.type} · {formatDistance(suggestion.straightLineMeters)} straight line</p><p className="text-sm text-[#8BBBB2]">{formatMinutes(suggestion.etaToPickupMinutes)} · Estimated, no live traffic</p>{suggestion.etaError && <p className="text-xs text-amber-300">Route estimate unavailable: {suggestion.etaError}</p>}</div><button disabled={busy || suggestion.vehicle.status !== "available"} onClick={() => assign(suggestion.vehicle)} className="px-4 py-2 rounded-lg bg-[#2A835F] disabled:opacity-40">Assign</button></div>)}</div>}
      </section>
    </div>

    {selected && <>
      <section className={`${card} flex flex-wrap gap-3 items-center`}>
        <div className="mr-auto"><h2 className="font-semibold">{selected.requestId} · {selected.status}</h2><p className="text-sm text-[#A5C1BB]">{selected.pickupLocation?.address} → {selected.destination?.address}</p></div>
        {selected.status === "assigned" && <><button disabled={busy} onClick={() => tracking("start")} className="px-4 py-2 rounded-lg bg-[#214B48]">Start tracking simulation</button><button disabled={busy} onClick={() => tracking("stop")} className="px-4 py-2 rounded-lg bg-[#214B48]">Stop simulation</button><button disabled={busy} onClick={complete} className="px-4 py-2 rounded-lg bg-[#2A835F]">Complete emergency</button></>}
      </section>

      <section className={card}>
        <div className="flex justify-between gap-3 items-center mb-4"><div><h2 className="font-semibold">Compare routes</h2><p className="text-sm text-[#A5C1BB]">Pickup to destination · estimated without live traffic</p></div><button onClick={compare} className="px-4 py-2 rounded-lg bg-[#2A835F]">Compare routes</button></div>
        {routeResult && <>
          <OperationsMap routes={routes} roadblocks={roadblocks} traffic={traffic} selected={[selected.pickupLocation.location, selected.destination.location]} />
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#A5C1BB]">
            <LegendItem color="bg-[#e4776b]" label="Full closure" simulated={simulatedRoadblock("full_closure")} />
            <LegendItem color="bg-[#d9a441]" label="Partial closure" simulated={simulatedRoadblock("partial")} />
            <LegendItem color="bg-[#68c99a]" label="Clear traffic" simulated={simulatedTraffic("clear")} />
            <LegendItem color="bg-[#d9a441]" label="Moderate traffic" simulated={simulatedTraffic("moderate")} />
            <LegendItem color="bg-[#e4776b]" label="Heavy traffic" simulated={simulatedTraffic("heavy")} />
            <LegendItem color="border-[#e4776b]" label="Excluded route" dashed />
          </div>
          <p className="mt-4 text-sm">{routeResult.recommendationReason}</p>
          {routeResult.warningMessage && <p className="text-amber-300 mt-2">{routeResult.warningMessage}</p>}
          <div className="overflow-x-auto mt-4"><table className="w-full text-sm"><thead><tr className="text-left text-[#8BBBB2]"><th className="p-2">Route</th><th>Distance</th><th>Base time</th><th>Adjusted</th><th>Condition</th></tr></thead><tbody>{routes.map((route, index) => <tr key={route.routeId ?? index} className="border-t border-white/10"><td className="p-2">{index === 0 ? "Recommended" : "Alternative"}{route.excluded ? " · Excluded" : ""}{route.dataSource === "simulated" && <span className="ml-2 rounded bg-amber-300/15 px-1.5 py-0.5 text-[10px] text-amber-200">Simulated</span>}</td><td>{route.distanceKm} km</td><td>{formatMinutes(route.baseDurationMinutes)}</td><td>{formatMinutes(route.adjustedDurationMinutes)}</td><td className="capitalize">{route.conditionLabel}</td></tr>)}</tbody></table></div>
        </>}
      </section>
    </>}
  </div>
}
