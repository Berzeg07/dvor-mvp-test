import bcrypt from 'bcryptjs'
import { COMMUNITY_INVITE_TTL_MS } from '@dvor/shared'
import { prisma } from '../src/lib/prisma.js'
import { createInviteCode } from '../src/lib/secret.js'

const DEMO_HOUSE = 'ЖК Северный'
const DEMO_ADDRESS = 'ул. Северная, 10'
const MANAGER_EMAIL = 'manager@dvor.local'
const MANAGER_PASSWORD = 'manager12345'
const RESIDENT_PASSWORD = 'resident12345'

const DEMO_APPEALS = [
  {
    title: 'Течёт стояк',
    body: 'На третьем этаже мокрый потолок у шахты.',
    place: 'Подъезд 2, 3 этаж',
    category: 'plumbing' as const,
    status: 'in_progress' as const,
    authorEmail: 'anna@dvor.local',
    steps: [{ status: 'in_progress' as const, comment: 'Сантехник назначен на завтра, 10:00', hours: 5 }],
  },
  {
    title: 'Не горит свет в подъезде',
    body: 'На первом этаже первого подъезда не работает освещение.',
    place: 'Подъезд 1, 1 этаж',
    category: 'electricity' as const,
    status: 'new' as const,
    authorEmail: 'boris@dvor.local',
    steps: [],
  },
  {
    title: 'Лифт не едет',
    body: 'Лифт во втором подъезде стоит между этажами.',
    place: 'Подъезд 2',
    category: 'elevator' as const,
    status: 'resolved' as const,
    authorEmail: 'anna@dvor.local',
    steps: [
      { status: 'in_progress' as const, comment: 'Вызван механик', hours: 3 },
      { status: 'resolved' as const, comment: 'Лифт запущен, изношена дверь шахты', hours: 8 },
    ],
  },
]

async function upsertUser(email: string, password: string, displayName: string, role: 'admin' | 'moderator' | 'user') {
  const passwordHash = await bcrypt.hash(password, 10)
  return prisma.user.upsert({
    where: { email },
    update: { passwordHash, displayName, role, isActive: true },
    create: { email, passwordHash, displayName, role, isActive: true },
  })
}

async function ensureManagerGrants(userId: string) {
  for (const section of ['communities', 'appeals'] as const) {
    await prisma.staffAccess.upsert({
      where: { userId_section: { userId, section } },
      update: { access: 'full' },
      create: { userId, section, access: 'full' },
    })
  }
}

async function ensureHouse(managerId: string) {
  const existing = await prisma.community.findFirst({
    where: {
      name: DEMO_HOUSE,
      memberships: { some: { userId: managerId, role: 'manager' } },
    },
  })
  if (existing) return existing

  return prisma.community.create({
    data: {
      name: DEMO_HOUSE,
      address: DEMO_ADDRESS,
      createdById: managerId,
      memberships: { create: { userId: managerId, role: 'manager' } },
    },
  })
}

async function ensureResident(communityId: string, userId: string) {
  await prisma.membership.upsert({
    where: { communityId_userId: { communityId, userId } },
    update: { role: 'resident' },
    create: { communityId, userId, role: 'resident' },
  })
}

async function ensureInvite(communityId: string, managerId: string) {
  const active = await prisma.invite.findFirst({
    where: { communityId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  })
  if (active) return active.code

  const created = await prisma.invite.create({
    data: {
      communityId,
      createdById: managerId,
      code: createInviteCode(),
      expiresAt: new Date(Date.now() + COMMUNITY_INVITE_TTL_MS),
    },
  })
  return created.code
}

async function ensureAppeal(
  communityId: string,
  managerId: string,
  authors: Map<string, string>,
  demo: (typeof DEMO_APPEALS)[number],
) {
  const existing = await prisma.appeal.findFirst({
    where: { communityId, title: demo.title },
  })
  if (existing) return

  const authorId = authors.get(demo.authorEmail)
  if (!authorId) throw new Error(`Demo author missing: ${demo.authorEmail}`)
  const createdAt = new Date('2026-12-01T09:00:00.000Z')

  await prisma.$transaction(async (tx) => {
    const appeal = await tx.appeal.create({
      data: {
        communityId,
        authorId,
        category: demo.category,
        title: demo.title,
        body: demo.body,
        place: demo.place,
        status: demo.status,
        createdAt,
      },
    })
    await tx.appealEvent.create({
      data: {
        appealId: appeal.id,
        actorId: authorId,
        type: 'created',
        toStatus: 'new',
        createdAt,
      },
    })
    let previous: 'new' | 'in_progress' | 'resolved' = 'new'
    for (const step of demo.steps) {
      const at = new Date(createdAt.getTime() + step.hours * 60 * 60 * 1000)
      await tx.appealEvent.create({
        data: {
          appealId: appeal.id,
          actorId: managerId,
          type: 'status_changed',
          fromStatus: previous,
          toStatus: step.status,
          comment: step.comment,
          createdAt: at,
        },
      })
      previous = step.status
    }
  })
}

async function main() {
  const adminEmail = (process.env.SUPERADMIN_EMAIL ?? 'admin@dvor.local').toLowerCase()
  const adminPassword = process.env.SUPERADMIN_PASSWORD ?? 'admin12345'
  const adminName = process.env.SUPERADMIN_DISPLAY_NAME ?? 'Admin'
  await upsertUser(adminEmail, adminPassword, adminName, 'admin')
  console.log(`Seeded admin: ${adminEmail}`)

  const manager = await upsertUser(MANAGER_EMAIL, MANAGER_PASSWORD, 'Игорь', 'moderator')
  await ensureManagerGrants(manager.id)
  const house = await ensureHouse(manager.id)
  const anna = await upsertUser('anna@dvor.local', RESIDENT_PASSWORD, 'Анна', 'user')
  const boris = await upsertUser('boris@dvor.local', RESIDENT_PASSWORD, 'Борис', 'user')
  await ensureResident(house.id, anna.id)
  await ensureResident(house.id, boris.id)
  const authors = new Map([
    [anna.email, anna.id],
    [boris.email, boris.id],
  ])
  for (const demo of DEMO_APPEALS) {
    await ensureAppeal(house.id, manager.id, authors, demo)
  }
  const code = await ensureInvite(house.id, manager.id)
  console.log(`Seeded demo house ${DEMO_HOUSE}, ${DEMO_ADDRESS}, invite code ${code}`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
