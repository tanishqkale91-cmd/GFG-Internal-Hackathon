import axios from "axios"

export const API_BASE_URL = String(import.meta.env.VITE_API_URL || "http://localhost:8000/api").trim().replace(/\/+$/, "")
export const api = axios.create({ baseURL: API_BASE_URL, withCredentials: false })
let unauthorizedHandler = () => {}
export const setUnauthorizedHandler = (handler) => { unauthorizedHandler = handler || (() => {}) }
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("accessToken")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
api.interceptors.response.use((response) => { const data = response.data?.data; if (data && typeof data === "object" && response.data?.message) Object.defineProperty(data, "responseMessage", { value: response.data.message, configurable: true }); return data }, (error) => {
  const status = error.response?.status
  const body = error.response?.data
  const requestUrl = String(error.config?.url || "").split(/[?#]/, 1)[0]
  const isAuthenticationForm = /^\/auth\/(?:login|register)(?:\/|$)/.test(requestUrl)
  if (status === 401 && !isAuthenticationForm) unauthorizedHandler()
  const messages = Array.isArray(body?.errors) ? body.errors.map((item) => item.msg || item.message || item.path || item.field).filter(Boolean) : []
  const message = [body?.message || error.message || "Request failed", ...messages].join(" · ")
  return Promise.reject(Object.assign(new Error(message), { status, errors: body?.errors || [] }))
})
export const get = (url, config) => api.get(url, config)
export const post = (url, data, config) => api.post(url, data, config)
export const patch = (url, data, config) => api.patch(url, data, config)
