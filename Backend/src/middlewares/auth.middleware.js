import jwt from "jsonwebtoken"
import { USER_ROLES } from "../constants.js"
import User from "../models/user.model.js"
import ApiError from "../utils/ApiError.js"
import asyncHandler from "../utils/asyncHandler.js"

export const verifyJWT = asyncHandler(async (req, res, next) => {
    const authorization = req.headers.authorization
    const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
    const token = req.cookies?.accessToken || bearerToken

    if (!token) throw new ApiError(401, "Authentication required")

    const decodedToken = jwt.verify(token, process.env.JWT_ACCESS_SECRET)
    if (!decodedToken?._id) throw new ApiError(401, "Invalid access token")

    const user = await User.findById(decodedToken._id)
    if (!user) throw new ApiError(401, "Invalid access token")
    if (!user.isActive) throw new ApiError(403, "Account is inactive")

    req.user = user
    return next()
})

export const authorizeRoles = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return next(new ApiError(403, "You are not authorized to access this resource"))
    }
    return next()
}
