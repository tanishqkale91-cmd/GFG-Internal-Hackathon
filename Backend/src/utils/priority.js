import { PRIORITY_LEVELS } from "../constants.js"

const ORDER = Object.freeze({
    [PRIORITY_LEVELS.CRITICAL]: 0,
    [PRIORITY_LEVELS.HIGH]: 1,
    [PRIORITY_LEVELS.MEDIUM]: 2,
    [PRIORITY_LEVELS.LOW]: 3
})
export const getPriorityRank = (priority) => ORDER[priority] ?? Number.MAX_SAFE_INTEGER
