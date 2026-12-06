import { EMERGENCY_STATUS } from "../constants.js"
import ApiError from "./ApiError.js"

export const ALLOWED = Object.freeze({
    [EMERGENCY_STATUS.PENDING]: Object.freeze([EMERGENCY_STATUS.ASSIGNED]),
    [EMERGENCY_STATUS.ASSIGNED]: Object.freeze([EMERGENCY_STATUS.COMPLETED]),
    [EMERGENCY_STATUS.COMPLETED]: Object.freeze([])
})

export const assertValidTransition = (from, to) => {
    if (!ALLOWED[from]?.includes(to)) {
        throw new ApiError(400, `Invalid emergency status transition: ${from} -> ${to}`)
    }
}
