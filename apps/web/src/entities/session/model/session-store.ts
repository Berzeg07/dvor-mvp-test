import type { AuthLogin, AuthRegister, AuthSession, AuthUser } from '@dvor/shared'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  fetchMeRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
} from '@/entities/session/api/auth-api'
import {
  clearTokens,
  readRefreshToken,
  readToken,
  saveTokens,
} from '@/shared/config/auth'

export const useSessionStore = defineStore('session', () => {
  const token = ref<string | null>(null)
  const refreshToken = ref<string | null>(null)
  const user = ref<AuthUser | null>(null)
  const isAuthenticated = computed(() => Boolean(token.value))

  function hydrate(): void {
    token.value = readToken()
    refreshToken.value = readRefreshToken()
  }

  function applySession(session: AuthSession): void {
    token.value = session.token
    refreshToken.value = session.refreshToken
    user.value = session.user
    saveTokens(session.token, session.refreshToken)
  }

  async function login(credentials: AuthLogin): Promise<void> {
    applySession(await loginRequest(credentials))
  }

  async function register(body: AuthRegister): Promise<void> {
    applySession(await registerRequest(body))
  }

  async function fetchMe(): Promise<void> {
    if (!token.value) return
    try {
      user.value = await fetchMeRequest()
      token.value = readToken()
      refreshToken.value = readRefreshToken()
    } catch (error) {
      clearSession()
      throw error
    }
  }

  async function logout(): Promise<void> {
    try {
      if (token.value) await logoutRequest(refreshToken.value)
    } finally {
      clearSession()
    }
  }

  function clearSession(): void {
    token.value = null
    refreshToken.value = null
    user.value = null
    clearTokens()
  }

  return {
    token,
    refreshToken,
    user,
    isAuthenticated,
    hydrate,
    login,
    register,
    logout,
    fetchMe,
  }
})
