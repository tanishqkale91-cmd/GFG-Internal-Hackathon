export const DB_NAME = "Intelligent-Route-Prediction"

export const USER_ROLES = Object.freeze({REQUESTER: "requester", OPERATOR: "operator", DISPATCHER: "dispatcher", ADMIN: "admin"})
export const EMERGENCY_STATUS = Object.freeze({ PENDING: "pending", ASSIGNED: "assigned", COMPLETED: "completed" })
export const EMERGENCY_TYPES = Object.freeze({ MEDICAL: "medical", FIRE: "fire", ACCIDENT: "accident", RESCUE: "rescue" })
export const PRIORITY_LEVELS = Object.freeze({ LOW: "low", MEDIUM: "medium", HIGH: "high", CRITICAL: "critical" })
export const VEHICLE_TYPES = Object.freeze({ AMBULANCE: "ambulance", FIRE_TRUCK: "fire_truck", POLICE: "police", RESCUE: "rescue" })
export const VEHICLE_STATUS = Object.freeze({ AVAILABLE: "available", ASSIGNED: "assigned", UNAVAILABLE: "unavailable" })
export const ROADBLOCK_CATEGORIES = Object.freeze({ ACCIDENT: "accident", CONSTRUCTION: "construction", FLOODING: "flooding", CONGESTION: "congestion", CLOSURE: "closure" })
export const ROADBLOCK_SEVERITY = Object.freeze({ PARTIAL: "partial", FULL_CLOSURE: "full_closure" })
export const TRAFFIC_CONDITIONS = Object.freeze({ CLEAR: "clear", MODERATE: "moderate", HEAVY: "heavy" })
export const DATA_SOURCES = Object.freeze({ USER_CREATED: "user-created", ADMIN_REPORTED: "admin-reported", SIMULATED: "simulated", PROVIDER: "provider" })
