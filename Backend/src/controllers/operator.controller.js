import { USER_ROLES } from "../constants.js"
import User from "../models/user.model.js"
import ApiError from "../utils/ApiError.js"
import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"
import { respondToDispatch } from "../services/dispatch.service.js"

export const createOperator = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body

    const existingUser = await User.findOne({ email })
    if (existingUser) {
        throw new ApiError(409, "An account with this email already exists")
    }

    const operator = await User.create({
        name,
        email,
        password,
        role: USER_ROLES.OPERATOR
    })

    return res.status(201).json(new ApiResponse(201, {
        operator: {
            _id: operator._id,
            name: operator.name,
            email: operator.email,
            role: operator.role,
            isActive: operator.isActive
        }
    }, "Operator account created successfully"))
})

export const listOperators = asyncHandler(async (req, res) => {
    const operators = await User.find({
        role: USER_ROLES.OPERATOR,
        isActive: true
    }).select("name email role isActive")

    return res.status(200).json(
        new ApiResponse(200, { operators }, "Operators retrieved successfully")
    )
})

export const respondToOffer = asyncHandler(async (req, res) => {
    const result = await respondToDispatch({
        requestId: req.params.requestId,
        operatorId: req.user._id,
        action: req.body.action,
        io: req.app.get("io")
    })

    return res.status(200).json(
        new ApiResponse(200, result, result.message)
    )
})

export const resetOperatorPassword = asyncHandler(async (req, res) => {
    const { operatorId } = req.params
    const { password } = req.body

    const operator = await User.findOne({
        _id: operatorId,
        role: USER_ROLES.OPERATOR
    })

    if (!operator) {
        throw new ApiError(404, "Operator not found")
    }

    operator.password = password
    await operator.save()

    return res.status(200).json(
        new ApiResponse(200, null, "Operator password reset successfully")
    )
})