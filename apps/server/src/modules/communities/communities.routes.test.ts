import { afterAll, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import { buildServer } from '../../app.js'
import { prisma } from '../../lib/prisma.js'

const hasDb = Boolean(process.env.DATABASE_URL)
const stamp = `community-${Date.now()}`

type Session = { token: string }
type Community = { id: string; invite: { code: string; url: string } | null }

describe.skipIf(!hasDb)('community routes', () => {
  const adminEmail = `admin-${stamp}@community-test.local`
  const managerEmail = `manager-${stamp}@community-test.local`
  const limitedEmail = `limited-${stamp}@community-test.local`
  const password = 'testpass12'

  afterAll(async () => {
    await prisma.community.deleteMany({ where: { name: { startsWith: `Дом ${stamp}` } } })
    await prisma.user
      .deleteMany({ where: { email: { endsWith: '@community-test.local' } } })
      .catch(() => undefined)
  })

  async function bearer(email: string, userPassword: string) {
    const app = await buildServer({ logger: false })
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email, password: userPassword },
    })
    await app.close()
    expect(response.statusCode).toBe(200)
    return (response.json() as Session).token
  }

  it('creates a house, rotates the invite, and hides an expired link', async () => {
    const passwordHash = await bcrypt.hash(password, 10)
    await prisma.user.create({
      data: { email: adminEmail, passwordHash, displayName: 'Суперадмин', role: 'admin' },
    })
    const adminToken = await bearer(adminEmail, password)
    const app = await buildServer({ logger: false })

    const created = await app.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        email: managerEmail,
        displayName: 'Игорь',
        sections: [
          { section: 'communities', access: 'full' },
          { section: 'appeals', access: 'limited' },
        ],
      },
    })
    expect(created.statusCode).toBe(200)
    const managerPassword = (created.json() as { password: string }).password

    const limited = await app.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        email: limitedEmail,
        displayName: 'Ольга',
        sections: [{ section: 'communities', access: 'limited' }],
      },
    })
    expect(limited.statusCode).toBe(200)
    const limitedPassword = (limited.json() as { password: string }).password
    await app.close()

    const managerToken = await bearer(managerEmail, managerPassword)
    const limitedToken = await bearer(limitedEmail, limitedPassword)
    const api = await buildServer({ logger: false })

    const guest = await api.inject({
      method: 'POST',
      url: '/communities',
      payload: { name: `Дом ${stamp}`, address: 'ул. Лесная, 12' },
    })
    expect(guest.statusCode).toBe(401)

    const invalid = await api.inject({
      method: 'POST',
      url: '/communities',
      headers: { authorization: `Bearer ${managerToken}` },
      payload: { name: 'Д', address: 'дом' },
    })
    expect(invalid.statusCode).toBe(400)
    expect(invalid.json()).toMatchObject({ error: 'VALIDATION_ERROR' })

    const house = await api.inject({
      method: 'POST',
      url: '/communities',
      headers: { authorization: `Bearer ${managerToken}` },
      payload: { name: `Дом ${stamp}`, address: 'ул. Лесная, 12' },
    })
    expect(house.statusCode).toBe(200)
    const community = house.json() as Community
    expect(community.invite?.url).toContain(`/register?code=${community.invite?.code}`)

    const rotated = await api.inject({
      method: 'POST',
      url: `/communities/${community.id}/invites`,
      headers: { authorization: `Bearer ${managerToken}` },
    })
    expect(rotated.statusCode).toBe(200)
    const next = rotated.json() as Community
    const nextCode = next.invite?.code
    expect(nextCode).toBeTruthy()
    expect(nextCode).not.toBe(community.invite?.code)

    const listed = await api.inject({
      method: 'GET',
      url: '/communities',
      headers: { authorization: `Bearer ${managerToken}` },
    })
    expect(listed.json()).toMatchObject({ items: [{ invite: { code: nextCode } }] })

    const revokedEmail = `revoked-${stamp}@community-test.local`
    const revoked = await api.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: revokedEmail,
        password,
        displayName: 'Старый код',
        inviteCode: community.invite?.code,
      },
    })
    expect(revoked.statusCode).toBe(400)
    expect(revoked.json()).toMatchObject({ error: 'INVITE_INVALID' })
    expect(await prisma.user.findUnique({ where: { email: revokedEmail } })).toBeNull()

    const missing = await api.inject({
      method: 'POST',
      url: '/communities/11111111-2222-4333-8444-555555555555/invites',
      headers: { authorization: `Bearer ${managerToken}` },
    })
    expect(missing.statusCode).toBe(404)
    expect(missing.json()).toMatchObject({ error: 'NOT_FOUND' })

    const limitedRotate = await api.inject({
      method: 'POST',
      url: `/communities/${community.id}/invites`,
      headers: { authorization: `Bearer ${limitedToken}` },
    })
    expect(limitedRotate.statusCode).toBe(403)

    const adminList = await api.inject({
      method: 'GET',
      url: '/communities',
      headers: { authorization: `Bearer ${adminToken}` },
    })
    expect(adminList.statusCode).toBe(200)
    expect(JSON.stringify(adminList.json())).toContain(`Дом ${stamp}`)

    await prisma.invite.update({
      where: { code: nextCode ?? '' },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })
    const expired = await api.inject({
      method: 'GET',
      url: '/communities',
      headers: { authorization: `Bearer ${managerToken}` },
    })
    expect(expired.json()).toMatchObject({ items: [{ id: community.id, invite: null }] })
    const expiredCard = await api.inject({
      method: 'GET',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${managerToken}` },
    })
    expect(expiredCard.json()).toMatchObject({ id: community.id, invite: null })

    const expiredEmail = `expired-${stamp}@community-test.local`
    const expiredRegister = await api.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: expiredEmail,
        password,
        displayName: 'Срок',
        inviteCode: nextCode,
      },
    })
    expect(expiredRegister.statusCode).toBe(400)
    expect(expiredRegister.json()).toMatchObject({ error: 'INVITE_INVALID' })
    expect(await prisma.user.findUnique({ where: { email: expiredEmail } })).toBeNull()
    await api.close()
  })

  it('opens a house, edits it, lists residents, and lets only an admin replace the manager', async () => {
    const passwordHash = await bcrypt.hash(password, 10)
    const adminEmail = `card-admin-${stamp}@community-test.local`
    const managerEmail = `card-manager-${stamp}@community-test.local`
    const nextEmail = `card-next-${stamp}@community-test.local`
    await prisma.user.create({
      data: { email: adminEmail, passwordHash, displayName: 'Суперадмин', role: 'admin' },
    })
    const adminToken = await bearer(adminEmail, password)
    const app = await buildServer({ logger: false })
    const created = await app.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        email: managerEmail,
        displayName: 'Игорь',
        sections: [{ section: 'communities', access: 'full' }],
      },
    })
    const nextManager = await app.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        email: nextEmail,
        displayName: 'Ольга',
        sections: [{ section: 'communities', access: 'limited' }],
      },
    })
    await app.close()
    const managerToken = await bearer(managerEmail, (created.json() as { password: string }).password)
    const nextToken = await bearer(nextEmail, (nextManager.json() as { password: string }).password)
    const nextId = (nextManager.json() as { manager: { id: string } }).manager.id
    const api = await buildServer({ logger: false })

    const house = await api.inject({
      method: 'POST',
      url: '/communities',
      headers: { authorization: `Bearer ${managerToken}` },
      payload: { name: `Дом ${stamp} карта`, address: 'ул. Лесная, 12' },
    })
    const community = house.json() as Community
    const registered = await api.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: `card-anna-${stamp}@community-test.local`,
        password,
        displayName: 'Анна',
        inviteCode: community.invite?.code,
      },
    })
    expect(registered.statusCode).toBe(200)

    const guest = await api.inject({ method: 'GET', url: `/communities/${community.id}` })
    expect(guest.statusCode).toBe(401)

    const stranger = await api.inject({
      method: 'GET',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${nextToken}` },
    })
    expect(stranger.statusCode).toBe(404)

    const detail = await api.inject({
      method: 'GET',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${managerToken}` },
    })
    expect(detail.statusCode).toBe(200)
    expect(detail.json()).toMatchObject({
      name: `Дом ${stamp} карта`,
      residents: [{ displayName: 'Анна' }],
    })
    expect(JSON.stringify(detail.json())).not.toContain('card-anna')

    const unknown = await api.inject({
      method: 'GET',
      url: '/communities/not-a-uuid',
      headers: { authorization: `Bearer ${managerToken}` },
    })
    expect(unknown.statusCode).toBe(404)

    const renamed = await api.inject({
      method: 'PATCH',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${managerToken}` },
      payload: { name: `Дом ${stamp} новый`, address: 'ул. Полевая, 3' },
    })
    expect(renamed.statusCode).toBe(200)
    expect(renamed.json()).toMatchObject({ name: `Дом ${stamp} новый`, address: 'ул. Полевая, 3' })

    const short = await api.inject({
      method: 'PATCH',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${managerToken}` },
      payload: { name: 'Д', address: 'дом' },
    })
    expect(short.statusCode).toBe(400)

    const managerSwap = await api.inject({
      method: 'PATCH',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${managerToken}` },
      payload: { name: `Дом ${stamp} новый`, address: 'ул. Полевая, 3', managerId: nextId },
    })
    expect(managerSwap.statusCode).toBe(403)

    const limitedEdit = await api.inject({
      method: 'PATCH',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${nextToken}` },
      payload: { name: `Дом ${stamp} новый`, address: 'ул. Полевая, 3' },
    })
    expect(limitedEdit.statusCode).toBe(403)

    const residentId = (detail.json() as { residents: { id: string }[] }).residents[0]?.id
    const residentManager = await api.inject({
      method: 'PATCH',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { name: `Дом ${stamp} новый`, address: 'ул. Полевая, 3', managerId: residentId },
    })
    expect(residentManager.statusCode).toBe(400)
    expect(residentManager.json()).toMatchObject({ error: 'MANAGER_INVALID' })

    const idle = await api.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        email: `card-idle-${stamp}@community-test.local`,
        displayName: 'Нуль',
        sections: [{ section: 'appeals', access: 'full' }],
      },
    })
    expect(idle.statusCode).toBe(200)
    const idleId = (idle.json() as { manager: { id: string } }).manager.id
    const turnedOff = await api.inject({
      method: 'PATCH',
      url: `/staff/managers/${idleId}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        displayName: 'Нуль',
        isActive: false,
        sections: [{ section: 'appeals', access: 'full' }],
      },
    })
    expect(turnedOff.statusCode).toBe(200)
    const inactiveManager = await api.inject({
      method: 'PATCH',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { name: `Дом ${stamp} новый`, address: 'ул. Полевая, 3', managerId: idleId },
    })
    expect(inactiveManager.statusCode).toBe(400)
    expect(inactiveManager.json()).toMatchObject({ error: 'MANAGER_INVALID' })

    const moved = await api.inject({
      method: 'PATCH',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { name: `Дом ${stamp} новый`, address: 'ул. Полевая, 3', managerId: nextId },
    })
    expect(moved.statusCode).toBe(200)
    expect(moved.json()).toMatchObject({ manager: { displayName: 'Ольга' }, residents: [{ displayName: 'Анна' }] })

    const lost = await api.inject({
      method: 'GET',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${managerToken}` },
    })
    expect(lost.statusCode).toBe(404)
    const gained = await api.inject({
      method: 'GET',
      url: `/communities/${community.id}`,
      headers: { authorization: `Bearer ${nextToken}` },
    })
    expect(gained.statusCode).toBe(200)
    await api.close()
  })
})
