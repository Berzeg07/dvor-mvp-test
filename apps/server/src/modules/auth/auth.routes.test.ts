import { createHash } from 'node:crypto'
import { afterAll, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import { buildServer } from '../../app.js'
import { prisma } from '../../lib/prisma.js'

const hasDb = Boolean(process.env.DATABASE_URL)
const stamp = `auth-${Date.now()}`

type Session = {
  token: string
  refreshToken: string
  user: { email: string; role: string; isActive: boolean }
}

describe.skipIf(!hasDb)('auth routes', () => {
  const password = 'testpass12'

  afterAll(async () => {
    await prisma.user
      .deleteMany({ where: { email: { contains: `auth-test-${stamp}` } } })
      .catch(() => undefined)
  })

  async function createUser(
    suffix: string,
    options?: { isActive?: boolean; role?: 'user' | 'moderator' | 'admin' },
  ) {
    const userEmail = `auth-test-${stamp}-${suffix}@dvor.local`
    await prisma.user.create({
      data: {
        email: userEmail,
        passwordHash: await bcrypt.hash(password, 10),
        displayName: 'Test',
        role: options?.role ?? 'user',
        isActive: options?.isActive ?? true,
      },
    })
    return userEmail
  }

  async function login(userEmail: string, userPassword = password) {
    const app = await buildServer({ logger: false })
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: userEmail, password: userPassword },
    })
    await app.close()
    return response
  }

  it('logs in and returns /auth/me', async () => {
    const userEmail = await createUser('happy', { role: 'admin' })
    const response = await login(userEmail)
    expect(response.statusCode).toBe(200)
    const session = response.json() as Session
    expect(session.token).toBeTruthy()
    expect(session.user).toMatchObject({ role: 'admin', isActive: true })

    const app = await buildServer({ logger: false })
    const me = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: `Bearer ${session.token}` },
    })
    expect(me.statusCode).toBe(200)
    expect(me.json()).toMatchObject({ role: 'admin', isActive: true })

    const missing = await app.inject({ method: 'GET', url: '/auth/me' })
    expect(missing.statusCode).toBe(401)
    await app.close()
  })

  it('rejects a malformed login', async () => {
    const app = await buildServer({ logger: false })
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'not-an-email', password: 'short' },
    })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({ error: 'VALIDATION_ERROR' })
    await app.close()
  })

  it('keeps a wrong password invalid and blocks a disabled account', async () => {
    const userEmail = await createUser('disabled', { isActive: false })
    const wrong = await login(userEmail, 'wrongpass1')
    expect(wrong.statusCode).toBe(401)
    expect(wrong.json()).toMatchObject({ error: 'INVALID_CREDENTIALS' })

    const disabled = await login(userEmail)
    expect(disabled.statusCode).toBe(403)
    expect(disabled.json()).toMatchObject({ error: 'ACCOUNT_DISABLED' })
  })

  it('rotates a refresh token and rejects reuse', async () => {
    const userEmail = await createUser('refresh')
    const first = await login(userEmail)
    const session = first.json() as Session

    const app = await buildServer({ logger: false })
    const rotated = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: session.refreshToken },
    })
    expect(rotated.statusCode).toBe(200)
    const next = rotated.json() as Session
    expect(next.refreshToken).not.toBe(session.refreshToken)

    const reused = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: session.refreshToken },
    })
    expect(reused.statusCode).toBe(401)
    expect(reused.json()).toMatchObject({ error: 'REFRESH_REVOKED' })
    await app.close()
  })

  it('rejects an expired refresh token', async () => {
    const userEmail = await createUser('expired')
    const first = await login(userEmail)
    const session = first.json() as Session
    const tokenHash = createHash('sha256').update(session.refreshToken).digest('hex')
    await prisma.refreshToken.update({
      where: { tokenHash },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })

    const app = await buildServer({ logger: false })
    const response = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: session.refreshToken },
    })
    expect(response.statusCode).toBe(401)
    expect(response.json()).toMatchObject({ error: 'REFRESH_EXPIRED' })
    await app.close()
  })

  it('rejects an unknown refresh token', async () => {
    const app = await buildServer({ logger: false })
    const response = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: 'missing-token' },
    })
    expect(response.statusCode).toBe(401)
    expect(response.json()).toMatchObject({ error: 'REFRESH_INVALID' })
    await app.close()
  })

  it('logout revokes the refresh family', async () => {
    const userEmail = await createUser('logout')
    const first = await login(userEmail)
    const session = first.json() as Session
    const app = await buildServer({ logger: false })
    const logout = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      headers: { authorization: `Bearer ${session.token}` },
      payload: { refreshToken: session.refreshToken },
    })
    expect(logout.statusCode).toBe(204)
    expect(logout.body).toBe('')

    const refresh = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: session.refreshToken },
    })
    expect(refresh.statusCode).toBe(401)
    expect(refresh.json()).toMatchObject({ error: 'REFRESH_REVOKED' })
    await app.close()
  })

  it('returns not found for /auth/me when the user is gone', async () => {
    const userEmail = await createUser('gone')
    const first = await login(userEmail)
    const session = first.json() as Session
    await prisma.user.delete({ where: { email: userEmail } })

    const app = await buildServer({ logger: false })
    const me = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: `Bearer ${session.token}` },
    })
    expect(me.statusCode).toBe(404)
    expect(me.json()).toMatchObject({ error: 'USER_NOT_FOUND' })
    await app.close()
  })
})
