import type { FastifyInstance, FastifyReply } from 'fastify'
import { ZodError } from 'zod'
import { z } from 'zod'
import { AppealListQuerySchema, AppealTransitionSchema, CreateAppealSchema } from '@dvor/shared'
import { AppealError, createAppeal, getAppeal, listAppeals, transitionAppeal } from './appeals.service.js'

function appealId(params: unknown) {
  const id = (params as { id?: string }).id
  const parsed = z.string().uuid().safeParse(id)
  if (!parsed.success) throw new AppealError('NOT_FOUND', 404)
  return parsed.data
}

function sendError(reply: FastifyReply, error: unknown) {
  if (error instanceof AppealError) {
    return reply.code(error.statusCode).send({ error: error.code })
  }
  if (error instanceof ZodError) {
    return reply.code(400).send({ error: 'VALIDATION_ERROR', details: error.flatten() })
  }
  throw error
}

export async function appealRoutes(app: FastifyInstance) {
  app.get('/appeals', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      const query = AppealListQuerySchema.parse(request.query)
      return await listAppeals(request.user.sub, request.user.role, query.status)
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.post('/appeals', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      const body = CreateAppealSchema.parse(request.body)
      return await createAppeal(request.user.sub, body)
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.get('/appeals/:id', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      return await getAppeal(request.user.sub, request.user.role, appealId(request.params))
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.post('/appeals/:id/transitions', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      const body = AppealTransitionSchema.parse(request.body)
      return await transitionAppeal(request.user.sub, request.user.role, appealId(request.params), body)
    } catch (error) {
      return sendError(reply, error)
    }
  })
}
