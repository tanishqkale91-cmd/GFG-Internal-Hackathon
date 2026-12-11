import LiveOperationsPanel from "./LiveOperationsPanel"

export default function LiveMap() {
  return <div className="space-y-5">
    <div>
      <p className="text-[#8BBBB2] text-xs tracking-[.25em]">LIVE OPERATIONS</p>
      <h1 className="text-3xl font-bold mt-2">Live Map</h1>
      <p className="text-[#A5C1BB] mt-2">Vehicles, active roadblocks and reported traffic.</p>
    </div>
    <LiveOperationsPanel height="560px" />
  </div>
}
