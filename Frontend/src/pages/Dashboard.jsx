/* oxlint-disable react/set-state-in-effect -- Dashboard data loads synchronize loading state from effects. */
import { useCallback, useEffect, useRef, useState } from "react"
import { Activity, Siren, Truck, AlertTriangle } from "lucide-react"
import { emergencyStats, listEmergencies } from "../services/emergencies"
import { activeRoadblocks } from "../services/roadblocks"
import { ROLES } from "../utils/roles"
import { subscribe } from "../services/socket"
import LiveOperationsPanel from "../components/LiveOperationsPanel"
import OperationsMap from "../components/OperationsMap"

const box = "glass-panel rounded-2xl border border-[#28635D] p-5"

export default function Dashboard({ user }) {
  const [data, setData] = useState(null)
  const [roads, setRoads] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [activeEmergency, setActiveEmergency] = useState(null)
  const [activeEmergencyLoading, setActiveEmergencyLoading] = useState(true)
  const [activeEmergencyError, setActiveEmergencyError] = useState("")
  const [vehicleLocation, setVehicleLocation] = useState(null)
  const [followingRequesterVehicle, setFollowingRequesterVehicle] = useState(false)
  const activeEmergencyId = useRef(null)
  const requester = user.role === ROLES.REQUESTER

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      if (requester) {
        const [pending, assigned, completed] = await Promise.all(["pending", "assigned", "completed"].map((status) => listEmergencies({ status, limit: 1 })))
        setData({ pending: pending.pagination.total, active: assigned.pagination.total, completed: completed.pagination.total })
      } else {
        const [stats, active] = await Promise.all([emergencyStats(), activeRoadblocks()])
        setData(stats)
        setRoads(active.length)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [requester])

  const loadActiveEmergency = useCallback(async () => {
    setActiveEmergencyLoading(true)
    setActiveEmergencyError("")
    try {
      const result = await listEmergencies({ status: "assigned", sort: "newest", limit: 1 })
      const nextEmergency = result.emergencies?.[0] || null
      const nextId = nextEmergency?._id ? String(nextEmergency._id) : null
      if (activeEmergencyId.current !== nextId) {
        setVehicleLocation(null)
        setFollowingRequesterVehicle(false)
      }
      activeEmergencyId.current = nextId
      setActiveEmergency(nextEmergency)
    } catch (err) {
      setActiveEmergencyError(err.message)
    } finally {
      setActiveEmergencyLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const retry = () => load()
    window.addEventListener("app:socket-reconnect", retry)
    const offs = [subscribe("emergency:created", retry), subscribe("emergency:statusChanged", retry), subscribe("vehicle:assigned", retry), subscribe("roadblock:updated", retry)]
    return () => {
      window.removeEventListener("app:socket-reconnect", retry)
      offs.forEach((off) => off())
    }
  }, [load])

  useEffect(() => {
    if (!requester) return undefined
    loadActiveEmergency()
    const reload = () => loadActiveEmergency()
    const offCreated = subscribe("emergency:created", reload)
    const offStatus = subscribe("emergency:statusChanged", reload)
    const offAssigned = subscribe("vehicle:assigned", ({ emergency, vehicle }) => {
      const assignedEmergencyId = emergency?._id ? String(emergency._id) : null
      if (assignedEmergencyId && assignedEmergencyId === activeEmergencyId.current) {
        setActiveEmergency(emergency)
        if (vehicle?.currentLocation) setVehicleLocation(vehicle.currentLocation)
      }
      loadActiveEmergency().then(() => {
        if (assignedEmergencyId && assignedEmergencyId === activeEmergencyId.current && vehicle?.currentLocation) {
          setVehicleLocation(vehicle.currentLocation)
        }
      })
    })
    const offLocation = subscribe("vehicle:location", (event) => {
      if (activeEmergencyId.current && String(event.emergencyId) === activeEmergencyId.current && event.location) {
        setVehicleLocation(event.location)
      }
    })
    const retry = () => loadActiveEmergency()
    window.addEventListener("app:socket-reconnect", retry)
    return () => {
      offCreated()
      offStatus()
      offAssigned()
      offLocation()
      window.removeEventListener("app:socket-reconnect", retry)
    }
  }, [requester, loadActiveEmergency])

  const cards = requester
    ? [{ label: "My pending requests", value: data?.pending, icon: Siren }, { label: "Assigned", value: data?.active, icon: Activity }, { label: "Completed", value: data?.completed, icon: Truck }]
    : [{ label: "Pending emergencies", value: data?.byStatus?.pending, icon: Siren }, { label: "Assigned emergencies", value: data?.byStatus?.assigned, icon: Activity }, { label: "Available vehicles", value: data?.vehicles?.available, icon: Truck }, { label: "Active roadblocks", value: roads, icon: AlertTriangle }]
  const requesterVehicles = vehicleLocation ? [{
    _id: "live",
    callSign: "Assigned vehicle",
    status: "assigned",
    currentLocation: vehicleLocation,
    dataSource: "simulated",
  }] : []
  const stopFollowingRequesterVehicle = useCallback(() => setFollowingRequesterVehicle(false), [])

  return <div className="space-y-7">
    <div>
      <p className="text-[#8BBBB2] text-xs tracking-[.25em]">OPERATIONS OVERVIEW</p>
      <h1 className="text-3xl font-bold mt-2">Good day, {user.name?.split(" ")[0]}</h1>
      <p className="text-[#A5C1BB] mt-2">Live emergency and response information.</p>
    </div>
    {error && <div role="alert" className="rounded-xl border border-red-500/30 p-4 text-red-200">{error}<button onClick={load} className="ml-4 underline">Retry</button></div>}
    <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">{cards.map((cardItem) => <div key={cardItem.label} className={box}><div className="flex items-center justify-between"><span className="text-sm text-[#A5C1BB]">{cardItem.label}</span><cardItem.icon className="text-[#68C99A]" /></div>{loading ? <div className="h-9 mt-4 animate-pulse bg-white/10 rounded" /> : <strong className="block text-3xl mt-4">{cardItem.value ?? "—"}</strong>}</div>)}</section>

    {requester ? <section className={`${box} space-y-4`}>
      <div><h2 className="font-semibold">My active emergency</h2></div>
      {activeEmergencyError && <p role="alert" className="text-red-300">{activeEmergencyError}<button type="button" onClick={loadActiveEmergency} className="ml-3 underline">Retry</button></p>}
      {activeEmergencyLoading ? <div className="h-24 animate-pulse rounded-xl bg-white/5" /> : !activeEmergency
        ? <p className="text-sm text-[#A5C1BB]">No active emergency. Create a request to track a vehicle.</p>
        : <>
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm"><strong>{activeEmergency.requestId}</strong> · <span className="capitalize">{activeEmergency.emergencyType}</span> · <span className="capitalize">{activeEmergency.status}</span></p><button type="button" disabled={!vehicleLocation} onClick={() => setFollowingRequesterVehicle((following) => !following)} className="rounded-lg bg-[#214B48] px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50">{followingRequesterVehicle ? "Stop following" : "Follow vehicle"}</button></div>
          {!vehicleLocation && <p className="text-sm text-[#A5C1BB]">Waiting for vehicle location…</p>}
          <OperationsMap
            height="380px"
            vehicles={requesterVehicles}
            selected={[activeEmergency.pickupLocation?.location, activeEmergency.destination?.location].filter(Boolean)}
            followVehicleId={followingRequesterVehicle && vehicleLocation ? "live" : undefined}
            onFollow={() => setFollowingRequesterVehicle(true)}
            onStopFollow={stopFollowingRequesterVehicle}
          />
        </>}
    </section> : <section className={box}>
      <div className="mb-4 flex items-center gap-3"><h2 className="font-semibold">Live Operations Map</h2><span className="rounded-full bg-[#2A835F]/20 px-2 py-1 text-[10px] font-semibold tracking-wider text-[#68C99A]">LIVE</span></div>
      <LiveOperationsPanel height="420px" showLegend={false} />
    </section>}

    <section className={box}><h2 className="font-semibold">Emergency status</h2>{loading ? <p className="mt-3 text-[#A5C1BB]">Loading live data…</p> : requester ? <p className="mt-3 text-sm text-[#A5C1BB]">Counts reflect your own requests.</p> : <div className="flex gap-4 mt-4 text-sm"><span>Pending: {data?.byStatus?.pending ?? "—"}</span><span>Assigned: {data?.byStatus?.assigned ?? "—"}</span><span>Completed: {data?.byStatus?.completed ?? "—"}</span></div>}</section>
  </div>
}
