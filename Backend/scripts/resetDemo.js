import "dotenv/config"
import mongoose from "mongoose"
import { VEHICLE_STATUS } from "../src/constants.js"
import connectDB from "../src/db/connectDB.js"
import Emergency from "../src/models/emergency.model.js"
import Roadblock from "../src/models/roadblock.model.js"
import Traffic from "../src/models/traffic.model.js"
import User from "../src/models/user.model.js"
import Vehicle from "../src/models/vehicle.model.js"
if (process.env.NODE_ENV === "production") throw new Error("Demo scripts are disabled in production")
try {
 await connectDB()
 const smokeUsers = await User.find({ email: /^smoke-/ }).select("_id")
 const smokeIds = smokeUsers.map((user) => user._id)
 const smokeEmergencies = await Emergency.deleteMany({ requestedBy: { $in: smokeIds } })
 const demoEmergencies = await Emergency.deleteMany({ description: /^\[demo\]/i })
 const demoRoadblocks = await Roadblock.deleteMany({ description: /^\[demo\]/i })
 const demoTraffic = await Traffic.deleteMany({ roadName: /^\[demo\]/i })
 const removedUsers = await User.deleteMany({ _id: { $in: smokeIds } })
 const released = await Vehicle.updateMany({}, { $set: { status: VEHICLE_STATUS.AVAILABLE, currentEmergencyId: null } })
 console.log(JSON.stringify({ demoEmergencies: demoEmergencies.deletedCount, smokeEmergencies: smokeEmergencies.deletedCount, roadblocks: demoRoadblocks.deletedCount, trafficReports: demoTraffic.deletedCount, smokeUsers: removedUsers.deletedCount, vehiclesReleased: released.modifiedCount }))
 console.log("Run npm run seed:vehicles to restore starting positions")
} catch (error) { console.error("Demo reset failed:", error.message); process.exitCode = 1 } finally { await mongoose.disconnect() }
