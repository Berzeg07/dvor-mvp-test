import { Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { AuthUserSchema, type AuthRegister } from '@dvor/shared'
import { prisma } from '../../lib/prisma.js'
import { addResident, CommunityError, requireActiveInvite } from '../communities/communities.service.js'
import { toAuthUser } from './auth.mapper.js'

export class AuthError extends Error {
  constructor(
    readonly code:
      | 'INVALID_CREDENTIALS'
      | 'USER_NOT_FOUND'
      | 'ACCOUNT_DISABLED'
      | 'EMAIL_TAKEN'
      | 'INVITE_INVALID',
    readonly statusCode: number,
  ) {
    super(code)
    this.name = 'AuthError'
  }
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
  if (!user) throw new AuthError('INVALID_CREDENTIALS', 401)

  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) throw new AuthError('INVALID_CREDENTIALS', 401)
  if (!user.isActive) throw new AuthError('ACCOUNT_DISABLED', 403)

  return { user: AuthUserSchema.parse(toAuthUser(user)), raw: user }
}

export async function registerUser(input: AuthRegister) {
  const email = input.email.toLowerCase()
  try {
    const user = await prisma.$transaction(async (tx) => {
      const communityId = await requireActiveInvite(tx, input.inviteCode)
      const created = await tx.user.create({
        data: {
          email,
          passwordHash: await bcrypt.hash(input.password, 10),
          displayName: input.displayName,
          role: 'user',
        },
      })
      await addResident(tx, created.id, communityId)
      return created
    })
    return { user: AuthUserSchema.parse(toAuthUser(user)), raw: user }
  } catch (error) {
    if (error instanceof CommunityError && error.code === 'INVITE_INVALID') {
      throw new AuthError('INVITE_INVALID', 400)
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AuthError('EMAIL_TAKEN', 409)
    }
    throw error
  }
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new AuthError('USER_NOT_FOUND', 404)
  return AuthUserSchema.parse(toAuthUser(user))
}
