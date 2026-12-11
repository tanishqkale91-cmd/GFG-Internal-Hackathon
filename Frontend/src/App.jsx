/* oxlint-disable react/set-state-in-effect -- Session bootstrap synchronizes the loading indicator from an effect. */
import { useCallback, useEffect, useState } from "react"
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom"
import { Toaster, toast } from "react-hot-toast"
import Sidebar from "./components/Sidebar"
import Topbar from "./components/Topbar"
import Dashboard from "./pages/Dashboard"
import Emergencies from "./pages/Emergencies"
import Dispatch from "./pages/Dispatch"
import LiveMap from "./components/LiveMap"
import Fleet from "./pages/Fleet"
import Roadblocks from "./pages/Roadblocks"
import UsersPage from "./pages/Users"
import Login from "./pages/Login"
import Register from "./pages/Register"
import { currentUser, clearSession, logout } from "./services/auth"
import { setUnauthorizedHandler } from "./services/api"
import { connect, disconnect, socket } from "./services/socket"
import { ROLES } from "./utils/roles"

export function ProtectedRoute({ user, loading, allowedRoles, children }) {
  const location = useLocation()
  const allowed = Boolean(user && allowedRoles?.includes(user.role))
  useEffect(() => { if (user && !allowed) toast.error("You do not have access to that page.") }, [user, allowed])
  if (loading) return <div className="p-10 text-[#A5C1BB]">Checking your session…</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!allowed) return <Navigate to="/" replace state={{ denied: true }} />
  return children
}
function Shell({ user, onLogout, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [connected, setConnected] = useState(socket.connected)
  useEffect(() => { const onConnect = () => setConnected(true); const onDisconnect = () => setConnected(false); socket.on("connect", onConnect); socket.on("disconnect", onDisconnect); return () => { socket.off("connect", onConnect); socket.off("disconnect", onDisconnect) } }, [])
  return <div className="min-h-screen flex bg-[#092328] text-white"><Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} role={user.role}/><div className="min-w-0 flex-1"><Topbar user={user} onLogout={onLogout} onMenuClick={() => setSidebarOpen(true)} connected={connected}/><main className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">{children}</main></div></div>
}
function AppRoutes() {
  const [user, setUser] = useState(null), [loading, setLoading] = useState(true)
  const navigate = useNavigate(), location = useLocation()
  const signOut = useCallback(() => { const wasSignedIn = Boolean(user); clearSession(); disconnect(); setUser(null); if (wasSignedIn) toast.error("Your session expired. Please sign in again."); if (location.pathname !== "/login") navigate("/login", { replace: true }) }, [location.pathname, navigate, user])
  useEffect(() => { setUnauthorizedHandler(signOut); return () => setUnauthorizedHandler(null) }, [signOut])
  useEffect(() => { let live = true; if (!sessionStorage.getItem("accessToken")) { setLoading(false); return } currentUser().then((data) => { if (live) setUser(data.user) }).catch(() => { clearSession() }).finally(() => { if (live) setLoading(false) }); return () => { live = false } }, [])
  useEffect(() => { if (!user) { disconnect(); return } const token = sessionStorage.getItem("accessToken"); connect(token); const onReconnect = () => window.dispatchEvent(new Event("app:socket-reconnect")); socket.on("connect", onReconnect); return () => { socket.off("connect", onReconnect); disconnect() } }, [user])
  const handleLogin = (nextUser) => { setUser(nextUser); navigate("/", { replace: true }) }
  const handleLogout = async () => { try { await logout() } catch (error) { toast.error(error.message) } finally { disconnect(); setUser(null); navigate("/login", { replace: true }) } }
  const allRoles = Object.values(ROLES), staffRoles = [ROLES.DISPATCHER, ROLES.ADMIN], adminRoles = [ROLES.ADMIN]
  const guarded = (allowedRoles, element) => <ProtectedRoute user={user} loading={loading} allowedRoles={allowedRoles}>{element}</ProtectedRoute>
  return <><Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace/> : <Login onLogin={handleLogin}/>}/>
    <Route path="/register" element={user ? <Navigate to="/" replace/> : <Register onRegistered={() => navigate("/login", { replace: true, state: { registered: true } })}/>}/>
    <Route path="/" element={guarded(allRoles, <Shell user={user} onLogout={handleLogout}><Dashboard user={user}/></Shell>)}/>
    <Route path="/emergencies" element={guarded(allRoles, <Shell user={user} onLogout={handleLogout}><Emergencies user={user}/></Shell>)}/>
    <Route path="/emergencies/:id" element={guarded(allRoles, <Shell user={user} onLogout={handleLogout}><Emergencies user={user} detail/></Shell>)}/>
    <Route path="/dispatch" element={guarded(staffRoles, <Shell user={user} onLogout={handleLogout}><Dispatch/></Shell>)}/>
    <Route path="/live-map" element={guarded(staffRoles, <Shell user={user} onLogout={handleLogout}><LiveMap/></Shell>)}/>
    <Route path="/fleet" element={guarded(staffRoles, <Shell user={user} onLogout={handleLogout}><Fleet user={user}/></Shell>)}/>
    <Route path="/roadblocks" element={guarded(staffRoles, <Shell user={user} onLogout={handleLogout}><Roadblocks user={user}/></Shell>)}/>
    <Route path="/users" element={guarded(adminRoles, <Shell user={user} onLogout={handleLogout}><UsersPage/></Shell>)}/>
    <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace/>}/>
  </Routes><Toaster position="top-right" toastOptions={{style:{background:"#10383A",color:"#fff",border:"1px solid #28635D"}}}/></>
}
export default function App(){return <BrowserRouter><AppRoutes/></BrowserRouter>}
