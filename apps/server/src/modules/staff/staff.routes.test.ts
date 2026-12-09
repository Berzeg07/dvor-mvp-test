import { afterAll, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import { buildServer } from '../../app.js'
import { prisma } from '../../lib/prisma.js'

const hasDb = Boolean(process.env.DATABASE_URL)
const stamp = `staff-${Date.now()}`

describe.skipIf(!hasDb)('staff and communities', () => {
  const adminEmail = `super-${stamp}@staff-test.local`
  const managerEmail = `manager-${stamp}@staff-test.local`
  const limitedEmail = `limited-${stamp}@staff-test.local`
  const residentEmail = `resident-${stamp}@staff-test.local`

  afterAll(async () => {
    await prisma.community.deleteMany({ where: { name: { startsWith: `Дом ${stamp}` } } })
    await prisma.user
      .deleteMany({ where: { email: { endsWith: '@staff-test.local' } } })
      .catch(() => undefined)
  })

  async function tokenFor(email: string, password: string) {
    const app = await buildServer({ logger: false })
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email, password },
    })
    await app.close()
    expect(response.statusCode).toBe(200)
    return response.json().token as string
  }

  it('lets a superadmin create a manager, and the manager open a community', async () => {
    const passwordHash = await bcrypt.hash('admin12345', 10)
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        displayName: 'Суперадмин',
        role: 'admin',
      },
    })
    const adminToken = await tokenFor(adminEmail, 'admin12345')
    const app = await buildServer({ logger: false })

    const forbidden = await app.inject({
      method: 'GET',
      url: '/staff/managers',
      headers: { authorization: 'Bearer nope' },
    })
    expect(forbidden.statusCode).toBe(401)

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
    expect(created.statusCode).toBe(200)
    const managerBody = created.json() as {
      password: string
      manager: { id: string; role: string }
    }
    expect(managerBody.manager.role).toBe('moderator')
    expect(managerBody.password.length).toBeGreaterThanOrEqual(8)

    const duplicate = await app.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        email: managerEmail,
        displayName: 'Игорь',
        sections: [],
      },
    })
    expect(duplicate.statusCode).toBe(409)
    expect(duplicate.json()).toMatchObject({ error: 'EMAIL_TAKEN' })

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

    const managerToken = await tokenFor(managerEmail, managerBody.password)
    const managerApp = await buildServer({ logger: false })
    const deniedList = await managerApp.inject({
      method: 'GET',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${managerToken}` },
    })
    expect(deniedList.statusCode).toBe(403)

    const house = await managerApp.inject({
      method: 'POST',
      url: '/communities',
      headers: { authorization: `Bearer ${managerToken}` },
      payload: { name: `Дом ${stamp}`, address: 'ул. Лесная, 12' },
    })
    expect(house.statusCode).toBe(200)
    const community = house.json() as { id: string; invite: { url: string; code: string } }
    expect(community.invite.url).toContain(`/register?code=${community.invite.code}`)

    const limitedToken = await tokenFor(limitedEmail, limitedPassword)
    const limitedCreate = await managerApp.inject({
      method: 'POST',
      url: '/communities',
      headers: { authorization: `Bearer ${limitedToken}` },
      payload: { name: `Дом ${stamp} 2`, address: 'ул. Полевая, 3' },
    })
    expect(limitedCreate.statusCode).toBe(403)

    const residentHash = await bcrypt.hash('resident123', 10)
    await prisma.user.create({
      data: {
        email: residentEmail,
        passwordHash: residentHash,
        displayName: 'Житель',
        role: 'user',
      },
    })
    const residentToken = await tokenFor(residentEmail, 'resident123')
    const residentCommunities = await managerApp.inject({
      method: 'GET',
      url: '/communities',
      headers: { authorization: `Bearer ${residentToken}` },
    })
    expect(residentCommunities.statusCode).toBe(403)

    const blockedDelete = await managerApp.inject({
      method: 'DELETE',
      url: `/staff/managers/${managerBody.manager.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {},
    })
    expect(blockedDelete.statusCode).toBe(409)
    expect(blockedDelete.json()).toMatchObject({ error: 'TRANSFER_REQUIRED' })

    const limitedId = (limited.json() as { manager: { id: string } }).manager.id
    const moved = await managerApp.inject({
      method: 'DELETE',
      url: `/staff/managers/${managerBody.manager.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { transferToUserId: limitedId },
    })
    expect(moved.statusCode).toBe(204)

    const houses = await managerApp.inject({
      method: 'GET',
      url: '/communities',
      headers: { authorization: `Bearer ${limitedToken}` },
    })
    expect(houses.statusCode).toBe(200)
    expect(houses.json()).toMatchObject({
      items: [{ name: `Дом ${stamp}`, manager: { id: limitedId } }],
    })

    await prisma.user.update({ where: { email: limitedEmail }, data: { isActive: false } })
    const disabled = await managerApp.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: limitedEmail, password: limitedPassword },
    })
    expect(disabled.statusCode).toBe(403)
    expect(disabled.json()).toMatchObject({ error: 'ACCOUNT_DISABLED' })

    await managerApp.close()
  })

  it('updates a manager, resets the password, and rejects a bad transfer', async () => {
    const passwordHash = await bcrypt.hash('admin12345', 10)
    const adminEmail = `edge-admin-${stamp}@staff-test.local`
    const managerEmail = `edge-manager-${stamp}@staff-test.local`
    const residentEmail = `edge-resident-${stamp}@staff-test.local`
    await prisma.user.create({
      data: { email: adminEmail, passwordHash, displayName: 'Суперадмин', role: 'admin' },
    })
    const adminToken = await tokenFor(adminEmail, 'admin12345')
    const app = await buildServer({ logger: false })

    const me = await app.inject({
      method: 'GET',
      url: '/staff/me',
      headers: { authorization: `Bearer ${adminToken}` },
    })
    expect(me.statusCode).toBe(200)
    expect(me.json()).toMatchObject({
      canConfigureAccess: true,
      sections: [
        { section: 'communities', access: 'full' },
        { section: 'appeals', access: 'full' },
      ],
    })

    const invalid = await app.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { email: 'not-mail', displayName: 'А', sections: [] },
    })
    expect(invalid.statusCode).toBe(400)
    expect(invalid.json()).toMatchObject({ error: 'VALIDATION_ERROR' })

    const duplicateSection = await app.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        email: managerEmail,
        displayName: 'Игорь',
        sections: [
          { section: 'communities', access: 'full' },
          { section: 'communities', access: 'limited' },
        ],
      },
    })
    expect(duplicateSection.statusCode).toBe(400)
    expect(duplicateSection.json()).toMatchObject({ error: 'DUPLICATE_SECTION' })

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
    expect(created.statusCode).toBe(200)
    const manager = created.json() as { password: string; manager: { id: string } }
    const managerLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: managerEmail, password: manager.password },
    })
    const managerSession = managerLogin.json() as { token: string; refreshToken: string }

    const managerMe = await app.inject({
      method: 'GET',
      url: '/staff/me',
      headers: { authorization: `Bearer ${managerSession.token}` },
    })
    expect(managerMe.json()).toMatchObject({
      canConfigureAccess: false,
      sections: [{ section: 'communities', access: 'full' }],
    })

    const updated = await app.inject({
      method: 'PATCH',
      url: `/staff/managers/${manager.manager.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        displayName: 'Игорь Петров',
        isActive: true,
        sections: [{ section: 'appeals', access: 'limited' }],
      },
    })
    expect(updated.statusCode).toBe(200)
    expect(updated.json()).toMatchObject({
      displayName: 'Игорь Петров',
      sections: [{ section: 'appeals', access: 'limited' }],
    })

    const adminRow = await prisma.user.findUniqueOrThrow({ where: { email: adminEmail } })
    const missingAdmin = await app.inject({
      method: 'PATCH',
      url: `/staff/managers/${adminRow.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { displayName: 'Чужой', isActive: true, sections: [] },
    })
    expect(missingAdmin.statusCode).toBe(404)

    const reset = await app.inject({
      method: 'POST',
      url: `/staff/managers/${manager.manager.id}/reset-password`,
      headers: { authorization: `Bearer ${adminToken}` },
    })
    expect(reset.statusCode).toBe(200)
    const nextPassword = (reset.json() as { password: string }).password
    const reused = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: managerSession.refreshToken },
    })
    expect(reused.statusCode).toBe(401)
    const oldPassword = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: managerEmail, password: manager.password },
    })
    expect(oldPassword.statusCode).toBe(401)
    const fresh = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: managerEmail, password: nextPassword },
    })
    expect(fresh.statusCode).toBe(200)

    const house = await app.inject({
      method: 'POST',
      url: '/communities',
      headers: { authorization: `Bearer ${(fresh.json() as { token: string }).token}` },
      payload: { name: `Дом ${stamp} край`, address: 'ул. Крайняя, 1' },
    })
    expect(house.statusCode).toBe(403)

    await prisma.user.update({
      where: { id: manager.manager.id },
      data: {
        staffAccess: { deleteMany: {}, create: [{ section: 'communities', access: 'full' }] },
      },
    })
    const restored = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: managerEmail, password: nextPassword },
    })
    const owned = await app.inject({
      method: 'POST',
      url: '/communities',
      headers: { authorization: `Bearer ${(restored.json() as { token: string }).token}` },
      payload: { name: `Дом ${stamp} край`, address: 'ул. Крайняя, 1' },
    })
    expect(owned.statusCode).toBe(200)

    await prisma.user.create({
      data: {
        email: residentEmail,
        passwordHash,
        displayName: 'Житель',
        role: 'user',
      },
    })
    const resident = await prisma.user.findUniqueOrThrow({ where: { email: residentEmail } })
    const badTarget = await app.inject({
      method: 'DELETE',
      url: `/staff/managers/${manager.manager.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { transferToUserId: resident.id },
    })
    expect(badTarget.statusCode).toBe(400)
    expect(badTarget.json()).toMatchObject({ error: 'TRANSFER_TARGET_INVALID' })

    const selfTarget = await app.inject({
      method: 'PATCH',
      url: `/staff/managers/${manager.manager.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        displayName: 'Игорь Петров',
        isActive: false,
        sections: [{ section: 'communities', access: 'full' }],
        transferToUserId: manager.manager.id,
      },
    })
    expect(selfTarget.statusCode).toBe(400)
    expect(selfTarget.json()).toMatchObject({ error: 'TRANSFER_TARGET_INVALID' })

    const spareEmail = `edge-spare-${stamp}@staff-test.local`
    const spare = await app.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        email: spareEmail,
        displayName: 'Запасной',
        sections: [],
      },
    })
    expect(spare.statusCode).toBe(200)
    const spareBody = spare.json() as { password: string; manager: { id: string } }
    const spareId = spareBody.manager.id
    const turnedOff = await app.inject({
      method: 'PATCH',
      url: `/staff/managers/${spareId}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { displayName: 'Запасной', isActive: false, sections: [] },
    })
    expect(turnedOff.statusCode).toBe(200)
    expect(turnedOff.json()).toMatchObject({ isActive: false })
    const blockedLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: spareEmail, password: spareBody.password },
    })
    expect(blockedLogin.statusCode).toBe(403)
    expect(blockedLogin.json()).toMatchObject({ error: 'ACCOUNT_DISABLED' })
    const turnedOn = await app.inject({
      method: 'PATCH',
      url: `/staff/managers/${spareId}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { displayName: 'Запасной', isActive: true, sections: [] },
    })
    expect(turnedOn.statusCode).toBe(200)
    expect(turnedOn.json()).toMatchObject({ isActive: true })
    const restoredLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: spareEmail, password: spareBody.password },
    })
    expect(restoredLogin.statusCode).toBe(200)
    const removed = await app.inject({
      method: 'DELETE',
      url: `/staff/managers/${spareId}`,
      headers: { authorization: `Bearer ${adminToken}` },
    })
    expect(removed.statusCode).toBe(204)

    await app.close()
  })
})
