import type { FastifyInstance, FastifyReply } from 'fastify'
import { ZodError } from 'zod'
import { CreateCommunitySchema, UpdateCommunitySchema } from '@dvor/shared'
import { StaffError, assertSection } from '../staff/staff.service.js'
import {
  CommunityError,
  createCommunity,
  getCommunity,
  listCommunities,
  rotateInvite,
  updateCommunity,
} from './communities.service.js'

function sendError(reply: FastifyReply, error: unknown) {
  if (error instanceof CommunityError || error instanceof StaffError) {
    return reply.code(error.statusCode).send({ error: error.code })
  }
  if (error instanceof ZodError) {
    return reply.code(400).send({ error: 'VALIDATION_ERROR', details: error.flatten() })
  }
  throw error
}

export async function communityRoutes(app: FastifyInstance) {
  app.get('/communities', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      await assertSection(request.user.sub, request.user.role, 'communities', 'limited')
      return await listCommunities(request.user.sub, request.user.role)
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.get('/communities/:id', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      await assertSection(request.user.sub, request.user.role, 'communities', 'limited')
      const params = request.params as { id: string }
      return await getCommunity(request.user.sub, request.user.role, params.id)
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.patch('/communities/:id', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      await assertSection(request.user.sub, request.user.role, 'communities', 'full')
      const params = request.params as { id: string }
      const body = UpdateCommunitySchema.parse(request.body)
      return await updateCommunity(request.user.sub, request.user.role, params.id, body)
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.post('/communities', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      await assertSection(request.user.sub, request.user.role, 'communities', 'full')
      const body = CreateCommunitySchema.parse(request.body)
      return await createCommunity(request.user.sub, body)
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.post(
    '/communities/:id/invites',
    { onRequest: [app.authenticate] },
    async (request, reply) => {
      try {
        await assertSection(request.user.sub, request.user.role, 'communities', 'full')
        const params = request.params as { id: string }
        return await rotateInvite(request.user.sub, request.user.role, params.id)
      } catch (error) {
        return sendError(reply, error)
      }
    },
  )
}
