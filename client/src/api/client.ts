import axios from 'axios'

const TOKEN_STORAGE_KEY = 'nexops_auth_token'

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()
const normalizedBaseUrl = (rawBaseUrl || 'http://localhost:5000').replace(/\/+$/, '')

// Keep backward compatibility if VITE_API_BASE_URL includes /api/incidents
export const apiOrigin = normalizedBaseUrl.endsWith('/api/incidents')
  ? normalizedBaseUrl.slice(0, -'/api/incidents'.length)
  : normalizedBaseUrl

export const getStoredToken = (): string | null => {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export const setStoredToken = (token: string | null) => {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts
  }
}

export const apiClient = axios.create({
  baseURL: apiOrigin,
  headers: {
    'Content-Type': 'application/json',
  },
})

type UnauthorizedHandler = () => void
let unauthorizedHandler: UnauthorizedHandler | null = null

export const onUnauthorized = (handler: UnauthorizedHandler | null) => {
  unauthorizedHandler = handler
}

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url || ''
      const isAuthEntry =
        requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/register')

      if (!isAuthEntry && getStoredToken()) {
        setStoredToken(null)
        unauthorizedHandler?.()
      }
    }
    return Promise.reject(error)
  }
)

export function extractApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: string; message?: string } | undefined
    if (typeof data?.error === 'string' && data.error.trim()) {
      return data.error
    }
    if (typeof data?.message === 'string' && data.message.trim()) {
      return data.message
    }
    if (!error.response) {
      return 'Unable to reach the backend API. Make sure the server is running.'
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message
  }
  return fallback
}
