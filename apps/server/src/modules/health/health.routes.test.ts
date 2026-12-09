import { describe, expect, it } from 'vitest'
import { buildServer } from '../../app.js'

describe('health routes', () => {
  it('returns ok', async () => {
    const app = await buildServer({ logger: false })
    const res = await app.inject({ method: 'GET', url: '/health' })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ ok: true, service: 'dvor-server' })
    await app.close()
  })
})
