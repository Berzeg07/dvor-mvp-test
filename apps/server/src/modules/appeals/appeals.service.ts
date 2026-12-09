import type { AppealStatus, MembershipRole } from '@prisma/client'
import {
  AppealDetailSchema,
  AppealListSchema,
  AppealSchema,
  appealTransitionError,
  type AppealTransition,
  type CreateAppeal,
} from '@dvor/shared'
import { prisma } from '../../lib/prisma.js'
import { listManagerCommunityIds, listMemberships } from '../communities/communities.service.js'

export class AppealError extends Error {
  constructor(
    readonly code:
      | 'NO_COMMUNITY'
      | 'NOT_FOUND'
      | 'FORBIDDEN'
      | 'INVALID_TRANSITION'
      | 'COMMENT_REQUIRED',
    readonly statusCode: number,
  ) {
    super(code)
    this.name = 'AppealError'
  }
}

const appealInclude = {
  author: { select: { id: true, displayName: true } },
} as const

type Membership = { communityId: string; role: MembershipRole }

function person(user: { id: string; displayName: string }) {
  return { id: user.id, displayName: user.displayName }
}

function toAppeal(appeal: {
  id: string
  category: CreateAppeal['category']
  title: string
  body: string
  place: string
  status: AppealStatus
  author: { id: string; displayName: string }
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: appeal.id,
    category: appeal.category,
    title: appeal.title,
    body: appeal.body,
    place: appeal.place,
    status: appeal.status,
    author: person(appeal.author),
    createdAt: appeal.createdAt.toISOString(),
    updatedAt: appeal.updatedAt.toISOString(),
  }
}

async function membershipsOf(userId: string) {
  const memberships = await listMemberships(userId)
  if (!memberships.length) throw new AppealError('NO_COMMUNITY', 404)
  return memberships
}

function homeCommunity(memberships: Membership[]) {
  return memberships.find((membership) => membership.role === 'resident') ?? memberships[0]
}

function canSee(
  memberships: Membership[],
  appeal: { communityId: string; authorId: string },
  userId: string,
) {
  const membership = memberships.find((item) => item.communityId === appeal.communityId)
  if (!membership) return false
  if (membership.role === 'manager') return true
  return appeal.authorId === userId
}

export async function createAppeal(userId: string, input: CreateAppeal) {
  const memberships = await membershipsOf(userId)
  const home = homeCommunity(memberships)
  if (!home) throw new AppealError('NO_COMMUNITY', 404)
  const appeal = await prisma.$transaction(async (tx) => {
    const created = await tx.appeal.create({
      data: {
        communityId: home.communityId,
        authorId: userId,
        category: input.category,
        title: input.title,
        body: input.body,
        place: input.place,
        status: 'new',
      },
    })
    await tx.appealEvent.create({
      data: {
        appealId: created.id,
        actorId: userId,
        type: 'created',
        toStatus: 'new',
      },
    })
    return tx.appeal.findUniqueOrThrow({ where: { id: created.id }, include: appealInclude })
  })
  return AppealSchema.parse(toAppeal(appeal))
}

export async function listAppeals(userId: string, role: string, status?: AppealStatus) {
  if (role === 'admin') {
    const communityIds = await listManagerCommunityIds(userId, role)
    if (!communityIds.length) throw new AppealError('NO_COMMUNITY', 404)
    const appeals = await prisma.appeal.findMany({
      where: { status, communityId: { in: communityIds } },
      include: appealInclude,
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
    return AppealListSchema.parse({ items: appeals.map(toAppeal) })
  }
  const memberships = await membershipsOf(userId)
  const managerIds = memberships
    .filter((membership) => membership.role === 'manager')
    .map((membership) => membership.communityId)
  const residentIds = memberships
    .filter((membership) => membership.role === 'resident')
    .map((membership) => membership.communityId)
  const or = [
    ...(managerIds.length ? [{ communityId: { in: managerIds } }] : []),
    ...(residentIds.length ? [{ communityId: { in: residentIds }, authorId: userId }] : []),
  ]
  const appeals = await prisma.appeal.findMany({
    where: {
      status,
      OR: or,
    },
    include: appealInclude,
    orderBy: { createdAt: 'desc' },
    take: 50,
  })
  return AppealListSchema.parse({ items: appeals.map(toAppeal) })
}

async function loadVisible(userId: string, role: string, appealId: string) {
  const appeal = await prisma.appeal.findUnique({
    where: { id: appealId },
    include: {
      ...appealInclude,
      events: {
        include: { actor: { select: { id: true, displayName: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  })
  if (!appeal) throw new AppealError('NOT_FOUND', 404)
  if (role === 'admin') {
    const communityIds = await listManagerCommunityIds(userId, role)
    if (!communityIds.length) throw new AppealError('NO_COMMUNITY', 404)
    if (!communityIds.includes(appeal.communityId)) throw new AppealError('NOT_FOUND', 404)
    return { appeal, isManager: true }
  }
  const memberships = await membershipsOf(userId)
  if (!canSee(memberships, appeal, userId)) throw new AppealError('NOT_FOUND', 404)
  const membership = memberships.find((item) => item.communityId === appeal.communityId)
  return { appeal, isManager: membership?.role === 'manager' }
}

function toDetail(appeal: Awaited<ReturnType<typeof loadVisible>>['appeal']) {
  return AppealDetailSchema.parse({
    appeal: toAppeal(appeal),
    events: appeal.events.map((event) => ({
      id: event.id,
      type: event.type,
      fromStatus: event.fromStatus,
      toStatus: event.toStatus,
      comment: event.comment,
      actor: person(event.actor),
      createdAt: event.createdAt.toISOString(),
    })),
  })
}

export async function getAppeal(userId: string, role: string, appealId: string) {
  const { appeal } = await loadVisible(userId, role, appealId)
  return toDetail(appeal)
}

export async function transitionAppeal(userId: string, role: string, appealId: string, input: AppealTransition) {
  const { appeal, isManager } = await loadVisible(userId, role, appealId)
  const problem = appealTransitionError(
    appeal.status,
    input.status,
    appeal.authorId === userId,
    isManager,
    input.comment ?? '',
  )
  if (problem === 'FORBIDDEN') throw new AppealError('FORBIDDEN', 403)
  if (problem === 'INVALID_TRANSITION') throw new AppealError('INVALID_TRANSITION', 409)
  if (problem === 'COMMENT_REQUIRED') throw new AppealError('COMMENT_REQUIRED', 400)

  const updated = await prisma.$transaction(async (tx) => {
    await tx.appeal.update({
      where: { id: appeal.id },
      data: { status: input.status },
    })
    await tx.appealEvent.create({
      data: {
        appealId: appeal.id,
        actorId: userId,
        type: 'status_changed',
        fromStatus: appeal.status,
        toStatus: input.status,
        comment: input.comment?.trim() ? input.comment.trim() : null,
      },
    })
    return tx.appeal.findUniqueOrThrow({
      where: { id: appeal.id },
      include: {
        ...appealInclude,
        events: {
          include: { actor: { select: { id: true, displayName: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    })
  })
  return toDetail(updated)
}
