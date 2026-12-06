import "dotenv/config"
import mongoose from "mongoose"
import { USER_ROLES } from "../src/constants.js"
import connectDB from "../src/db/connectDB.js"
import User from "../src/models/user.model.js"

const seedUsers = async () => {
    const seedEntries = [
        {
            name: "Seed Admin",
            email: process.env.SEED_ADMIN_EMAIL,
            password: process.env.SEED_ADMIN_PASSWORD,
            role: USER_ROLES.ADMIN
        },
        {
            name: "Seed Dispatcher",
            email: process.env.SEED_DISPATCHER_EMAIL,
            password: process.env.SEED_DISPATCHER_PASSWORD,
            role: USER_ROLES.DISPATCHER
        }
    ]

    for (const entry of seedEntries) {
        if (!entry.email || !entry.password) {
            throw new Error("Seed user email and password environment variables are required")
        }

        const email = entry.email.trim().toLowerCase()
        const existingUser = await User.findOne({ email }).select("+password")
        if (existingUser) {
            existingUser.name = entry.name
            existingUser.password = entry.password
            existingUser.role = entry.role
            existingUser.isActive = true
            await existingUser.save()
            console.log(`Updated seeded ${entry.role} user`)
            continue
        }

        await User.create({ ...entry, email })
        console.log(`Created seeded ${entry.role} user`)
    }
}

try {
    await connectDB()
    await seedUsers()
} catch (error) {
    console.error("User seeding failed:", error.message)
    process.exitCode = 1
} finally {
    await mongoose.disconnect()
}
