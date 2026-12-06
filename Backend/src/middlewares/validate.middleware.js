import { validationResult } from "express-validator"
import ApiError from "../utils/ApiError.js"

const validate = (req, res, next) => {
    const result = validationResult(req)
    if (!result.isEmpty()) {
        throw new ApiError(400, "Validation failed", result.array())
    }
    return next()
}

export default validate
