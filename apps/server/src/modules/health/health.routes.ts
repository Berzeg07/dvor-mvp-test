import type { FastifyInstance } from 'fastify'
import { HealthSchema } from '@dvor/shared'

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', async () => {
    return HealthSchema.parse({
      ok: true,
      service: 'dvor-server',
    })
  })
}
