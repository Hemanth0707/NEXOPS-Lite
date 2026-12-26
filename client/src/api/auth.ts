import { apiClient, setStoredToken } from './client'

export interface AuthUser {
  _id: string
  name: string
  email: string
  role: 'Operator' | 'Admin'
  createdAt?: string
}

export interface AuthResponse {
  token: string
  user: AuthUser
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>('/api/auth/login', { email, password })
  setStoredToken(response.data.token)
  return response.data
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>('/api/auth/register', {
    name,
    email,
    password,
  })
  setStoredToken(response.data.token)
  return response.data
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const response = await apiClient.get<{ user: AuthUser }>('/api/auth/me')
  return response.data.user
}

export function clearAuthSession() {
  setStoredToken(null)
}
