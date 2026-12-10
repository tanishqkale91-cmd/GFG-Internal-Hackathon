import "dotenv/config"
import mongoose from "mongoose"
import connectDB from "./src/db/connectDB.js"
import User from "./src/models/user.model.js"
import { USER_ROLES } from "./src/constants.js"

const createTestOperator = async () => {
    try {
        const email = "nagpur.operator@example.com"
        const password = process.env.TEST_OPERATOR_PASSWORD

        if (!password || password.length < 8) {
            throw new Error("Set TEST_OPERATOR_PASSWORD to a password of at least 8 characters")
        }

        await connectDB()

        const existingUser = await User.findOne({ email })

        if (existingUser) {
            if (existingUser.role !== USER_ROLES.OPERATOR) {
                throw new Error("This email already belongs to a non-operator account")
            }

            console.log("Operator already exists.")
            console.log("Operator ID:", existingUser._id.toString())
            return
        }

        const operator = await User.create({
            name: "Nagpur Test Operator",
            email,
            password,
            role: USER_ROLES.OPERATOR,
            isActive: true
        })

        console.log("Test operator created successfully!")
        console.log("Email:", operator.email)
        console.log("Operator ID:", operator._id.toString())
    } catch (error) {
        console.error("Failed to create operator:", error.message)
        process.exitCode = 1
    } finally {
        await mongoose.disconnect()
    }
}

createTestOperator()