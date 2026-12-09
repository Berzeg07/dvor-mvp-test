import type { AuthLogin, AuthRegister, AuthSession, AuthUser } from '@dvor/shared'
import { apiFetch } from '@/shared/api/http'

export function loginRequest(credentials: AuthLogin): Promise<AuthSession> {
  return apiFetch<AuthSession>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

export function registerRequest(body: AuthRegister): Promise<AuthSession> {
  return apiFetch<AuthSession>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function fetchMeRequest(): Promise<AuthUser> {
  return apiFetch<AuthUser>('/auth/me')
}

export function logoutRequest(refreshToken: string | null): Promise<void> {
  return apiFetch<void>('/auth/logout', {
    method: 'POST',
    body: JSON.stringify(refreshToken ? { refreshToken } : {}),
  })
}
