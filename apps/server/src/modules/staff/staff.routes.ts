import type { FastifyInstance, FastifyReply } from 'fastify'
import { ZodError } from 'zod'
import {
  CreateManagerSchema,
  DeleteManagerSchema,
  UpdateManagerSchema,
} from '@dvor/shared'
import {
  createManager,
  deleteManager,
  getStaffMe,
  listStaff,
  resetManagerPassword,
  StaffError,
  updateManager,
} from './staff.service.js'

function sendError(reply: FastifyReply, error: unknown) {
  if (error instanceof StaffError) {
    return reply.code(error.statusCode).send({
      error: error.code,
      ...(error.communities ? { communities: error.communities } : {}),
    })
  }
  if (error instanceof ZodError) {
    return reply.code(400).send({ error: 'VALIDATION_ERROR', details: error.flatten() })
  }
  throw error
}

export async function staffRoutes(app: FastifyInstance) {
  app.get('/staff/me', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      return await getStaffMe(request.user.sub, request.user.role)
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.get('/staff/managers', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      const me = await getStaffMe(request.user.sub, request.user.role)
      if (!me.canConfigureAccess) throw new StaffError('FORBIDDEN', 403)
      return await listStaff()
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.post('/staff/managers', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      const me = await getStaffMe(request.user.sub, request.user.role)
      if (!me.canConfigureAccess) throw new StaffError('FORBIDDEN', 403)
      const body = CreateManagerSchema.parse(request.body)
      return await createManager(body)
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.patch('/staff/managers/:id', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      const me = await getStaffMe(request.user.sub, request.user.role)
      if (!me.canConfigureAccess) throw new StaffError('FORBIDDEN', 403)
      const body = UpdateManagerSchema.parse(request.body)
      const params = request.params as { id: string }
      return await updateManager(params.id, body)
    } catch (error) {
      return sendError(reply, error)
    }
  })

  app.post(
    '/staff/managers/:id/reset-password',
    { onRequest: [app.authenticate] },
    async (request, reply) => {
      try {
        const me = await getStaffMe(request.user.sub, request.user.role)
        if (!me.canConfigureAccess) throw new StaffError('FORBIDDEN', 403)
        const params = request.params as { id: string }
        return await resetManagerPassword(params.id)
      } catch (error) {
        return sendError(reply, error)
      }
    },
  )

  app.delete('/staff/managers/:id', { onRequest: [app.authenticate] }, async (request, reply) => {
    try {
      const me = await getStaffMe(request.user.sub, request.user.role)
      if (!me.canConfigureAccess) throw new StaffError('FORBIDDEN', 403)
      const body = DeleteManagerSchema.parse(request.body ?? {})
      const params = request.params as { id: string }
      await deleteManager(params.id, body.transferToUserId)
      return reply.code(204).send()
    } catch (error) {
      return sendError(reply, error)
    }
  })
}
