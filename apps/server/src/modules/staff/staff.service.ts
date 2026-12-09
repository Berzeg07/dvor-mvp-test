import bcrypt from 'bcryptjs'
import { Prisma } from '@prisma/client'
import type { StaffGrant, StaffSection } from '@dvor/shared'
import { StaffMeSchema, StaffUserSchema } from '@dvor/shared'
import { prisma } from '../../lib/prisma.js'
import { createPassword } from '../../lib/secret.js'
import {
  communitiesBlockingDeactivation,
  transferManagerCommunities,
} from '../communities/communities.service.js'

const ALL_SECTIONS: StaffGrant[] = [
  { section: 'communities', access: 'full' },
  { section: 'appeals', access: 'full' },
]

type StaffUserRecord = Prisma.UserGetPayload<{
  include: {
    staffAccess: true
    memberships: { include: { community: true } }
  }
}>

export class StaffError extends Error {
  constructor(
    readonly code:
      | 'FORBIDDEN'
      | 'NOT_FOUND'
      | 'EMAIL_TAKEN'
      | 'ACCOUNT_DISABLED'
      | 'TRANSFER_REQUIRED'
      | 'TRANSFER_TARGET_INVALID'
      | 'DUPLICATE_SECTION',
    readonly statusCode: number,
    readonly communities?: { id: string; name: string }[],
  ) {
    super(code)
    this.name = 'StaffError'
  }
}

const userInclude = {
  staffAccess: true,
  memberships: {
    where: { role: 'manager' as const },
    include: { community: true },
  },
} satisfies Prisma.UserInclude

function uniqueGrants(sections: StaffGrant[]): StaffGrant[] {
  const seen = new Set<string>()
  for (const grant of sections) {
    if (seen.has(grant.section)) throw new StaffError('DUPLICATE_SECTION', 400)
    seen.add(grant.section)
  }
  return sections
}

function toStaffUser(user: StaffUserRecord) {
  const sections =
    user.role === 'admin'
      ? ALL_SECTIONS
      : user.staffAccess.map((row) => ({ section: row.section, access: row.access }))
  return StaffUserSchema.parse({
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role === 'admin' ? 'admin' : 'moderator',
    isActive: user.isActive,
    sections,
    communities: user.memberships.map((membership) => ({
      id: membership.community.id,
      name: membership.community.name,
    })),
  })
}

async function loadStaff(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: userInclude })
  if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
    throw new StaffError('FORBIDDEN', 403)
  }
  if (!user.isActive) throw new StaffError('ACCOUNT_DISABLED', 403)
  return user
}

export async function assertSection(
  userId: string,
  role: string,
  section: StaffSection,
  need: 'full' | 'limited',
) {
  const user = await loadStaff(userId)
  if (user.role !== role) throw new StaffError('FORBIDDEN', 403)
  if (user.role === 'admin') return user
  const grant = user.staffAccess.find((row) => row.section === section)
  if (!grant) throw new StaffError('FORBIDDEN', 403)
  if (need === 'full' && grant.access !== 'full') throw new StaffError('FORBIDDEN', 403)
  return user
}

export async function getStaffMe(userId: string, role: string) {
  const user = await loadStaff(userId)
  if (user.role !== role) throw new StaffError('FORBIDDEN', 403)
  return StaffMeSchema.parse({
    canConfigureAccess: user.role === 'admin',
    sections:
      user.role === 'admin'
        ? ALL_SECTIONS
        : user.staffAccess.map((row) => ({ section: row.section, access: row.access })),
  })
}

export async function listStaff() {
  const users = await prisma.user.findMany({
    where: { role: { in: ['admin', 'moderator'] } },
    include: userInclude,
    orderBy: { createdAt: 'asc' },
  })
  users.sort((left, right) => {
    if (left.role === right.role) return left.createdAt.getTime() - right.createdAt.getTime()
    return left.role === 'admin' ? -1 : 1
  })
  return { items: users.map(toStaffUser) }
}

async function revokeSessions(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

async function ensureTransfer(userId: string, transferToUserId: string | undefined) {
  const blocked = await communitiesBlockingDeactivation(userId)
  if (!blocked.length) return
  if (!transferToUserId) throw new StaffError('TRANSFER_REQUIRED', 409, blocked)
  const target = await prisma.user.findUnique({ where: { id: transferToUserId } })
  if (!target || !target.isActive || target.role !== 'moderator' || target.id === userId) {
    throw new StaffError('TRANSFER_TARGET_INVALID', 400)
  }
  await transferManagerCommunities(userId, target.id)
}

export async function createManager(input: {
  email: string
  displayName: string
  sections: StaffGrant[]
}) {
  const sections = uniqueGrants(input.sections)
  const password = createPassword()
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        displayName: input.displayName,
        passwordHash: await bcrypt.hash(password, 10),
        role: 'moderator',
        staffAccess: {
          create: sections.map((grant) => ({ section: grant.section, access: grant.access })),
        },
      },
      include: userInclude,
    })
    return { manager: toStaffUser(user), password }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new StaffError('EMAIL_TAKEN', 409)
    }
    throw error
  }
}

export async function updateManager(
  id: string,
  input: {
    displayName: string
    isActive: boolean
    sections: StaffGrant[]
    transferToUserId?: string
  },
) {
  const sections = uniqueGrants(input.sections)
  const current = await prisma.user.findUnique({ where: { id } })
  if (!current || current.role !== 'moderator') throw new StaffError('NOT_FOUND', 404)
  if (current.isActive && !input.isActive) {
    await ensureTransfer(id, input.transferToUserId)
  }
  const user = await prisma.$transaction(async (tx) => {
    await tx.staffAccess.deleteMany({ where: { userId: id } })
    return tx.user.update({
      where: { id },
      data: {
        displayName: input.displayName,
        isActive: input.isActive,
        staffAccess: {
          create: sections.map((grant) => ({ section: grant.section, access: grant.access })),
        },
      },
      include: userInclude,
    })
  })
  if (!input.isActive) await revokeSessions(id)
  return toStaffUser(user)
}

export async function resetManagerPassword(id: string) {
  const current = await prisma.user.findUnique({ where: { id } })
  if (!current || current.role !== 'moderator') throw new StaffError('NOT_FOUND', 404)
  const password = createPassword()
  await prisma.user.update({
    where: { id },
    data: { passwordHash: await bcrypt.hash(password, 10) },
  })
  await revokeSessions(id)
  return { password }
}

export async function deleteManager(id: string, transferToUserId?: string) {
  const current = await prisma.user.findUnique({ where: { id } })
  if (!current || current.role !== 'moderator') throw new StaffError('NOT_FOUND', 404)
  await ensureTransfer(id, transferToUserId)
  await revokeSessions(id)
  await prisma.user.delete({ where: { id } })
}
