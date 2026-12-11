export const ROLES = Object.freeze({ REQUESTER: "requester", DISPATCHER: "dispatcher", ADMIN: "admin" })
const STAFF = [ROLES.DISPATCHER, ROLES.ADMIN]
const ADMIN = [ROLES.ADMIN]
export const canAccess = (role, feature) => {
  const allowed = { dashboard: Object.values(ROLES), emergencies: Object.values(ROLES), createEmergency: Object.values(ROLES), dispatch: STAFF, liveMap: STAFF, fleet: STAFF, roadblocks: STAFF, roadblockManagement: ADMIN, vehicleManagement: ADMIN, users: ADMIN }
  return Boolean(allowed[feature]?.includes(role))
}
const all = [
  { label: "Dashboard", to: "/", feature: "dashboard" }, { label: "Emergencies", to: "/emergencies", feature: "emergencies" },
  { label: "Dispatch Center", to: "/dispatch", feature: "dispatch" }, { label: "Live Map", to: "/live-map", feature: "liveMap" },
  { label: "Fleet", to: "/fleet", feature: "fleet" }, { label: "Roadblocks", to: "/roadblocks", feature: "roadblocks" }, { label: "Users", to: "/users", feature: "users" }
]
export const navItemsForRole = (role) => all.filter((item) => canAccess(role, item.feature))
