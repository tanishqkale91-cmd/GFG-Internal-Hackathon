import ApiError from "../utils/ApiError.js"

export const notFound = (req, res, next) => {
    next(new ApiError(404, `Route not found: ${req.originalUrl}`))
}

export const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || err.status || 500
    let message = err.message || "Internal server error"
    let errors = Array.isArray(err.errors) ? err.errors : []

    if (err instanceof ApiError) {
        statusCode = err.statusCode
    } else if (err.name === "ValidationError") {
        statusCode = 400
        errors = Object.values(err.errors || {}).map(({ path, message: detail }) => ({ path, message: detail }))
        message = "Validation failed"
    } else if (err.name === "CastError") {
        statusCode = 400
        errors = [{ path: err.path, value: err.value, message }]
        message = "Invalid value"
    } else if (err.code === 11000) {
        statusCode = 409
        const fields = Object.keys(err.keyValue || {})
        errors = fields.map((field) => ({ field, value: err.keyValue[field] }))
        message = "Duplicate key error"
    } else if (["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(err.name)) {
        statusCode = 401
        errors = []
        message = "Invalid or expired token"
    }

    const body = { success: false, statusCode, message, errors }
    if (process.env.NODE_ENV === "development") body.stack = err.stack
    res.status(statusCode).json(body)
}
