import { post } from "./api"
export const compareRoutes = (origin, destination) => post("/routes/alternatives", { origin, destination })
