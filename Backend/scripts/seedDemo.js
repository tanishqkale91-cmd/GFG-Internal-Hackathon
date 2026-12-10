import "dotenv/config"
import mongoose from "mongoose"
import { DATA_SOURCES, EMERGENCY_TYPES, PRIORITY_LEVELS, ROADBLOCK_CATEGORIES, ROADBLOCK_SEVERITY, TRAFFIC_CONDITIONS, USER_ROLES } from "../src/constants.js"
import connectDB from "../src/db/connectDB.js"
import User from "../src/models/user.model.js"
import Emergency from "../src/models/emergency.model.js"
import Roadblock from "../src/models/roadblock.model.js"
import Traffic from "../src/models/traffic.model.js"
import { toGeoPoint } from "../src/utils/geo.js"
if (process.env.NODE_ENV === "production") throw new Error("Demo scripts are disabled in production")
const email = process.env.SEED_DEMO_REQUESTER_EMAIL, password = process.env.SEED_DEMO_REQUESTER_PASSWORD
if (!email || !password) throw new Error("Set SEED_DEMO_REQUESTER_EMAIL and SEED_DEMO_REQUESTER_PASSWORD first")
try {
 await connectDB()
 let user = await User.findOne({ email: email.toLowerCase() })
 if (!user) user = await User.create({ name: "Demo Requester", email, password, role: USER_ROLES.REQUESTER })
 const tag = "[demo]"
 if (!await Traffic.exists({ roadName: `${tag} demo congestion` })) await Traffic.create({ condition: TRAFFIC_CONDITIONS.MODERATE, roadName: `${tag} demo congestion`, location: toGeoPoint({ lat: 21.19, lng: 79.14 }), radiusMeters: 150, dataSource: DATA_SOURCES.SIMULATED })
 if (!await Roadblock.exists({ description: `${tag} construction` })) await Roadblock.create({ category: ROADBLOCK_CATEGORIES.CONSTRUCTION, severity: ROADBLOCK_SEVERITY.PARTIAL, description: `${tag} construction`, location: toGeoPoint({ lat: 21.20, lng: 79.16 }), radiusMeters: 100, dataSource: DATA_SOURCES.SIMULATED })
 const defs = [[EMERGENCY_TYPES.MEDICAL, PRIORITY_LEVELS.CRITICAL, "critical medical response"], [EMERGENCY_TYPES.ACCIDENT, PRIORITY_LEVELS.MEDIUM, "multi vehicle collision"], [EMERGENCY_TYPES.RESCUE, PRIORITY_LEVELS.LOW, "animal rescue request"]]
 for (const [emergencyType, priority, desc] of defs) if (!await Emergency.exists({ requestedBy: user._id, description: `${tag} ${desc}` })) await Emergency.create({ emergencyType, priority, description: `${tag} ${desc}`, requestedBy: user._id, pickupLocation: { address: "Nagpur demo pickup", location: toGeoPoint({ lat: 21.1458, lng: 79.0882 }) }, destination: { address: "Nagpur demo destination", location: toGeoPoint({ lat: 21.17, lng: 79.06 }) } })
 console.log("Demo requester and tagged demo records are ready")
} catch (error) { console.error("Demo seed failed:", error.message); process.exitCode = 1 } finally { await mongoose.disconnect() }
