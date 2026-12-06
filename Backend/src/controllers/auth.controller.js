import { validationResult } from "express-validator"
import { USER_ROLES } from "../constants.js"
import User from "../models/user.model.js"
import ApiError from "../utils/ApiError.js"
import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"

const getValidationErrors = (req) => {
    const result = validationResult(req)
    if (!result.isEmpty()) throw new ApiError(400, "Validation failed", result.array())
}

const getSafeUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
})

const getCookieOptions = () => ({
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production"
})

export const register = asyncHandler(async (req, res) => {
    getValidationErrors(req)

    const { name, email, password } = req.body
    const existingUser = await User.findOne({ email })
    if (existingUser) throw new ApiError(409, "Email is already registered")

    const user = await User.create({
        name,
        email,
        password,
        role: USER_ROLES.REQUESTER
    })

    return res.status(201).json(new ApiResponse(201, { user: getSafeUser(user) }, "User registered successfully"))
})

export const login = asyncHandler(async (req, res) => {
    getValidationErrors(req)

    const { email, password } = req.body
    const user = await User.findOne({ email }).select("+password")
    if (!user || !(await user.isPasswordCorrect(password))) {
        throw new ApiError(401, "Invalid email or password")
    }
    if (!user.isActive) throw new ApiError(403, "Account is inactive")

    const accessToken = user.generateAccessToken()
    return res
        .cookie("accessToken", accessToken, getCookieOptions())
        .status(200)
        .json(new ApiResponse(200, { user: getSafeUser(user), accessToken }, "Login successful"))
})

export const logout = asyncHandler(async (req, res) => {
    return res
        .clearCookie("accessToken", getCookieOptions())
        .status(200)
        .json(new ApiResponse(200, {}, "Logout successful"))
})

export const getCurrentUser = asyncHandler(async (req, res) => {
    return res.status(200).json(new ApiResponse(200, { user: getSafeUser(req.user) }))
})
