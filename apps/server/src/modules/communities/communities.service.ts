import { Prisma } from '@prisma/client'
import { z } from 'zod'
import {
  COMMUNITY_INVITE_TTL_MS,
  CommunityDetailSchema,
  CommunitySchema,
  type CreateCommunity,
  type UpdateCommunity,
} from '@dvor/shared'
import { env } from '../../config/env.js'
import { prisma } from '../../lib/prisma.js'
import { createInviteCode } from '../../lib/secret.js'

const communityInclude = {
  memberships: {
    where: { role: 'manager' as const },
    include: { user: true },
    orderBy: { createdAt: 'asc' as const },
  },
  invites: {
    where: { revokedAt: null },
    orderBy: { createdAt: 'desc' as const },
    take: 1,
  },
} satisfies Prisma.CommunityInclude

type CommunityRecord = Prisma.CommunityGetPayload<{ include: typeof communityInclude }>

export class CommunityError extends Error {
  constructor(
    readonly code: 'FORBIDDEN' | 'NOT_FOUND' | 'INVITE_INVALID' | 'MANAGER_INVALID',
    readonly statusCode: number,
  ) {
    super(code)
    this.name = 'CommunityError'
  }
}

function inviteUrl(code: string) {
  const origin = env.RESIDENT_ORIGIN.replace(/\/$/, '')
  return `${origin}/register?code=${code}`
}

function toCommunity(community: CommunityRecord) {
  const manager = community.memberships[0]
  if (!manager) throw new CommunityError('NOT_FOUND', 404)
  const invite = community.invites[0]
  const active =
    invite && invite.expiresAt.getTime() > Date.now()
      ? {
          code: invite.code,
          expiresAt: invite.expiresAt.toISOString(),
          url: inviteUrl(invite.code),
        }
      : null
  return CommunitySchema.parse({
    id: community.id,
    name: community.name,
    address: community.address,
    invite: active,
    manager: { id: manager.user.id, displayName: manager.user.displayName },
  })
}

async function issueInvite(communityId: string, createdById: string, tx: Prisma.TransactionClient) {
  await tx.invite.updateMany({
    where: { communityId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await tx.invite.create({
        data: {
          communityId,
          createdById,
          code: createInviteCode(),
          expiresAt: new Date(Date.now() + COMMUNITY_INVITE_TTL_MS),
        },
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') continue
      throw error
    }
  }
  throw new Error('INVITE_CODE_EXHAUSTED')
}

export async function listCommunities(userId: string, role: string) {
  const communities = await prisma.community.findMany({
    where: role === 'admin' ? undefined : { memberships: { some: { userId, role: 'manager' } } },
    include: communityInclude,
    orderBy: { createdAt: 'desc' },
  })
  return { items: communities.map(toCommunity) }
}

export async function createCommunity(userId: string, input: CreateCommunity) {
  const community = await prisma.$transaction(async (tx) => {
    const created = await tx.community.create({
      data: {
        name: input.name,
        address: input.address,
        createdById: userId,
        memberships: { create: { userId, role: 'manager' } },
      },
    })
    await issueInvite(created.id, userId, tx)
    return tx.community.findUniqueOrThrow({ where: { id: created.id }, include: communityInclude })
  })
  return toCommunity(community)
}

function parseCommunityId(communityId: string) {
  const parsed = z.string().uuid().safeParse(communityId)
  if (!parsed.success) throw new CommunityError('NOT_FOUND', 404)
  return parsed.data
}

async function visibleCommunity(userId: string, role: string, communityId: string) {
  const id = parseCommunityId(communityId)
  const community = await prisma.community.findUnique({
    where: { id },
    include: communityInclude,
  })
  if (!community) throw new CommunityError('NOT_FOUND', 404)
  if (role !== 'admin' && !community.memberships.some((membership) => membership.userId === userId)) {
    throw new CommunityError('NOT_FOUND', 404)
  }
  return community
}

async function residentRows(communityId: string) {
  return prisma.membership.findMany({
    where: { communityId, role: 'resident' },
    include: { user: { select: { id: true, displayName: true } } },
    orderBy: { createdAt: 'asc' },
  })
}

function toDetail(community: CommunityRecord, residents: Awaited<ReturnType<typeof residentRows>>) {
  return CommunityDetailSchema.parse({
    ...toCommunity(community),
    residents: residents.map((membership) => ({
      id: membership.user.id,
      displayName: membership.user.displayName,
    })),
  })
}

export async function getCommunity(userId: string, role: string, communityId: string) {
  const community = await visibleCommunity(userId, role, communityId)
  const residents = await residentRows(community.id)
  return toDetail(community, residents)
}

export async function updateCommunity(
  userId: string,
  role: string,
  communityId: string,
  input: UpdateCommunity,
) {
  const community = await visibleCommunity(userId, role, communityId)
  if (input.managerId && role !== 'admin') throw new CommunityError('FORBIDDEN', 403)

  let nextManagerId = community.memberships[0]?.userId
  if (input.managerId && input.managerId !== nextManagerId) {
    const next = await prisma.user.findUnique({ where: { id: input.managerId } })
    if (!next || !next.isActive || next.role !== 'moderator') {
      throw new CommunityError('MANAGER_INVALID', 400)
    }
    nextManagerId = next.id
  }

  await prisma.$transaction(async (tx) => {
    await tx.community.update({
      where: { id: community.id },
      data: { name: input.name, address: input.address },
    })
    const currentManagerId = community.memberships[0]?.userId
    if (!nextManagerId || nextManagerId === currentManagerId) return
    if (currentManagerId) {
      await tx.membership.deleteMany({
        where: { communityId: community.id, userId: currentManagerId, role: 'manager' },
      })
      await tx.invite.updateMany({
        where: { communityId: community.id, createdById: currentManagerId },
        data: { createdById: nextManagerId },
      })
    }
    await tx.membership.upsert({
      where: { communityId_userId: { communityId: community.id, userId: nextManagerId } },
      create: { communityId: community.id, userId: nextManagerId, role: 'manager' },
      update: { role: 'manager' },
    })
    await tx.community.update({
      where: { id: community.id },
      data: { createdById: nextManagerId },
    })
  })

  return getCommunity(userId, role, community.id)
}

export async function rotateInvite(userId: string, role: string, communityId: string) {
  const community = await prisma.community.findUnique({
    where: { id: communityId },
    include: { memberships: { where: { userId, role: 'manager' } } },
  })
  if (!community) throw new CommunityError('NOT_FOUND', 404)
  if (role !== 'admin' && community.memberships.length === 0) {
    throw new CommunityError('NOT_FOUND', 404)
  }
  await prisma.$transaction(async (tx) => {
    await issueInvite(communityId, userId, tx)
  })
  const fresh = await prisma.community.findUniqueOrThrow({
    where: { id: communityId },
    include: communityInclude,
  })
  return toCommunity(fresh)
}

export async function requireActiveInvite(tx: Prisma.TransactionClient, inviteCode: string) {
  const code = inviteCode.trim().toUpperCase()
  const invite = await tx.invite.findUnique({ where: { code } })
  if (!invite || invite.revokedAt || invite.expiresAt.getTime() <= Date.now()) {
    throw new CommunityError('INVITE_INVALID', 400)
  }
  return invite.communityId
}

export async function addResident(
  tx: Prisma.TransactionClient,
  userId: string,
  communityId: string,
) {
  await tx.membership.create({
    data: { communityId, userId, role: 'resident' },
  })
}

export async function listManagerCommunityIds(userId: string, role: string) {
  if (role === 'admin') {
    const communities = await prisma.community.findMany({ select: { id: true } })
    return communities.map((community) => community.id)
  }
  const memberships = await listMemberships(userId)
  return memberships
    .filter((membership) => membership.role === 'manager')
    .map((membership) => membership.communityId)
}

export async function listMemberships(userId: string) {
  return prisma.membership.findMany({
    where: { userId },
    select: { communityId: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })
}

export async function communitiesBlockingDeactivation(userId: string) {
  const memberships = await prisma.membership.findMany({
    where: { userId, role: 'manager' },
    include: {
      community: {
        include: {
          memberships: {
            where: { role: 'manager', userId: { not: userId }, user: { isActive: true } },
          },
        },
      },
    },
  })
  return memberships
    .filter((membership) => membership.community.memberships.length === 0)
    .map((membership) => ({ id: membership.community.id, name: membership.community.name }))
}

export async function transferManagerCommunities(fromUserId: string, toUserId: string) {
  const memberships = await prisma.membership.findMany({
    where: { userId: fromUserId, role: 'manager' },
  })
  await prisma.$transaction(async (tx) => {
    for (const membership of memberships) {
      await tx.membership.delete({ where: { id: membership.id } })
      await tx.membership.upsert({
        where: { communityId_userId: { communityId: membership.communityId, userId: toUserId } },
        create: { communityId: membership.communityId, userId: toUserId, role: 'manager' },
        update: { role: 'manager' },
      })
      await tx.community.update({
        where: { id: membership.communityId },
        data: { createdById: toUserId },
      })
      await tx.invite.updateMany({
        where: { communityId: membership.communityId, createdById: fromUserId },
        data: { createdById: toUserId },
      })
    }
  })
}
