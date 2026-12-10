import "dotenv/config"
import mongoose from "mongoose"
import { DATA_SOURCES, ROADBLOCK_CATEGORIES, ROADBLOCK_SEVERITY } from "../src/constants.js"
import connectDB from "../src/db/connectDB.js"
import Roadblock from "../src/models/roadblock.model.js"
import Traffic from "../src/models/traffic.model.js"
import { getBestRoute } from "../src/services/routing.service.js"
import { toGeoPoint } from "../src/utils/geo.js"
if (process.env.NODE_ENV === "production") throw new Error("Demo scripts are disabled in production")
const mode = process.argv[2]
const origin = { lat: 21.1458, lng: 79.0882 }, destination = { lat: 21.17, lng: 79.06 }
try {
 await connectDB()
 if (mode === "flood") {
  let point
  try { const result = await getBestRoute(origin, destination); const coords = result.recommendedRoute?.geometry?.coordinates; if (!coords?.length) throw new Error("Route has no geometry"); const [lng, lat] = coords[Math.floor(coords.length / 2)]; point = { lat, lng } }
  catch { point = { lat: 21.1579, lng: 79.0741 }; console.log("OSRM unavailable; using fallback flood point 21.1579,79.0741") }
  const description = "[demo] flood"
  const record = await Roadblock.findOneAndUpdate({ description }, { $set: { category: ROADBLOCK_CATEGORIES.FLOODING, severity: ROADBLOCK_SEVERITY.FULL_CLOSURE, location: toGeoPoint(point), radiusMeters: 150, active: true, dataSource: DATA_SOURCES.SIMULATED } }, { upsert: true, new: true, runValidators: true })
  console.log(`Demo flood roadblock ready: ${record._id}`)
 } else if (mode === "clear") {
  const [roads, traffic] = await Promise.all([Roadblock.updateMany({ description: /^\[demo\]/i, active: true }, { $set: { active: false } }), Traffic.updateMany({ roadName: /^\[demo\]/i, active: true }, { $set: { active: false } })])
  console.log(JSON.stringify({ roadblocksResolved: roads.modifiedCount, trafficReportsResolved: traffic.modifiedCount }))
 } else throw new Error("Use flood or clear")
} catch (error) { console.error("Demo incident operation failed:", error.message); process.exitCode = 1 } finally { await mongoose.disconnect() }
