import { api } from './http'

export interface User {
  id: number
  username: string
  email?: string
  role: string
  avatar?: string
  bio?: string
  is_banned: boolean
  created_at?: string
}

export interface LoginPayload {
  username: string
  password: string
}

export interface LoginResult {
  access_token: string
  refresh_token: string
  token_type: string
  user: User
}

export const authApi = {
  register: (data: { username: string; password: string; email?: string }) =>
    api.post('/auth/register', data),
  login: (data: LoginPayload) =>
    api.post<LoginResult>('/auth/login', data),
  refresh: (refresh_token: string) =>
    api.post('/auth/refresh', { refresh_token }),
  me: () => api.get<User>('/auth/me'),
  updateMe: (data: Partial<User>) => api.put('/auth/me', data),
  changePassword: (old_password: string, new_password: string) =>
    api.put('/auth/me/password', { old_password, new_password }),
  adminVerify: (username: string, password: string) =>
    api.post('/auth/admin-verify', { username, password }),
}
