import { afterAll, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import { buildServer } from '../../app.js'
import { prisma } from '../../lib/prisma.js'

const hasDb = Boolean(process.env.DATABASE_URL)
const stamp = `appeal-${Date.now()}`

type Session = { token: string; user: { id: string; role: string } }
type AppealCard = { id: string; status: string; author: { displayName: string } }

describe.skipIf(!hasDb)('resident registration and appeals', () => {
  const adminEmail = `admin-${stamp}@appeal-test.local`
  const managerEmail = `manager-${stamp}@appeal-test.local`
  const password = 'testpass12'
  const appealBody = {
    category: 'plumbing',
    title: 'Течёт стояк',
    body: 'На третьем этаже мокрый потолок у шахты.',
    place: 'Подъезд 2, 3 этаж',
  }

  afterAll(async () => {
    await prisma.community.deleteMany({ where: { name: { startsWith: `Дом ${stamp}` } } })
    await prisma.user.deleteMany({ where: { email: { endsWith: '@appeal-test.local' } } }).catch(() => undefined)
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
    return response.json() as Session
  }

  it('registers a resident by invite and keeps a bad code from creating a user', async () => {
    const passwordHash = await bcrypt.hash(password, 10)
    await prisma.user.create({
      data: { email: adminEmail, passwordHash, displayName: 'Суперадмин', role: 'admin' },
    })
    const admin = await bearer(adminEmail, password)
    const app = await buildServer({ logger: false })
    const created = await app.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: {
        email: managerEmail,
        displayName: 'Игорь',
        sections: [
          { section: 'communities', access: 'full' },
          { section: 'appeals', access: 'full' },
        ],
      },
    })
    const managerPassword = (created.json() as { password: string }).password
    await app.close()

    const manager = await bearer(managerEmail, managerPassword)
    const api = await buildServer({ logger: false })
    const house = await api.inject({
      method: 'POST',
      url: '/communities',
      headers: { authorization: `Bearer ${manager.token}` },
      payload: { name: `Дом ${stamp}`, address: 'ул. Лесная, 12' },
    })
    const invite = house.json() as { invite: { code: string } }
    const badEmail = `bad-${stamp}@appeal-test.local`
    const bad = await api.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: badEmail,
        password,
        displayName: 'Пётр',
        inviteCode: 'NOTEXIST',
      },
    })
    expect(bad.statusCode).toBe(400)
    expect(bad.json()).toMatchObject({ error: 'INVITE_INVALID' })
    expect(await prisma.user.findUnique({ where: { email: badEmail } })).toBeNull()

    const residentEmail = `anna-${stamp}@appeal-test.local`
    const registered = await api.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: residentEmail,
        password,
        displayName: 'Анна',
        inviteCode: invite.invite.code.toLowerCase(),
      },
    })
    expect(registered.statusCode).toBe(200)
    const resident = registered.json() as Session
    expect(resident.user.role).toBe('user')
    const membership = await prisma.membership.findFirst({
      where: { user: { email: residentEmail }, role: 'resident' },
    })
    expect(membership).toBeTruthy()

    const taken = await api.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: residentEmail,
        password,
        displayName: 'Анна',
        inviteCode: invite.invite.code,
      },
    })
    expect(taken.statusCode).toBe(409)
    expect(taken.json()).toMatchObject({ error: 'EMAIL_TAKEN' })

    const guest = await api.inject({ method: 'GET', url: '/appeals' })
    expect(guest.statusCode).toBe(401)

    const invalidAppeal = await api.inject({
      method: 'POST',
      url: '/appeals',
      headers: { authorization: `Bearer ${resident.token}` },
      payload: { ...appealBody, title: 'Ок' },
    })
    expect(invalidAppeal.statusCode).toBe(400)

    const createdAppeal = await api.inject({
      method: 'POST',
      url: '/appeals',
      headers: { authorization: `Bearer ${resident.token}` },
      payload: appealBody,
    })
    expect(createdAppeal.statusCode).toBe(200)
    const appeal = createdAppeal.json() as AppealCard
    expect(appeal.status).toBe('new')
    expect(appeal.author.displayName).toBe('Анна')

    const adminInbox = await api.inject({
      method: 'GET',
      url: '/appeals',
      headers: { authorization: `Bearer ${admin.token}` },
    })
    expect(adminInbox.statusCode).toBe(200)
    expect(adminInbox.json().items).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: appeal.id })]),
    )

    const detail = await api.inject({
      method: 'GET',
      url: `/appeals/${appeal.id}`,
      headers: { authorization: `Bearer ${resident.token}` },
    })
    expect(detail.statusCode).toBe(200)
    expect(detail.json()).toMatchObject({
      events: [{ type: 'created', fromStatus: null, toStatus: 'new', comment: null }],
    })

    const borisEmail = `boris-${stamp}@appeal-test.local`
    const boris = await api.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: borisEmail,
        password,
        displayName: 'Борис',
        inviteCode: invite.invite.code,
      },
    })
    const borisToken = (boris.json() as Session).token
    const hidden = await api.inject({
      method: 'GET',
      url: `/appeals/${appeal.id}`,
      headers: { authorization: `Bearer ${borisToken}` },
    })
    expect(hidden.statusCode).toBe(404)
    expect(hidden.json()).toMatchObject({ error: 'NOT_FOUND' })

    const ownList = await api.inject({
      method: 'GET',
      url: '/appeals',
      headers: { authorization: `Bearer ${resident.token}` },
    })
    expect(ownList.json()).toMatchObject({ items: [{ id: appeal.id }] })
    const neighborList = await api.inject({
      method: 'GET',
      url: '/appeals',
      headers: { authorization: `Bearer ${borisToken}` },
    })
    expect(neighborList.json()).toMatchObject({ items: [] })

    const residentWork = await api.inject({
      method: 'POST',
      url: `/appeals/${appeal.id}/transitions`,
      headers: { authorization: `Bearer ${resident.token}` },
      payload: { status: 'in_progress', comment: 'Сама починю' },
    })
    expect(residentWork.statusCode).toBe(403)

    const missingComment = await api.inject({
      method: 'POST',
      url: `/appeals/${appeal.id}/transitions`,
      headers: { authorization: `Bearer ${manager.token}` },
      payload: { status: 'in_progress', comment: 'ок' },
    })
    expect(missingComment.statusCode).toBe(400)
    expect(missingComment.json()).toMatchObject({ error: 'COMMENT_REQUIRED' })

    const managerCancel = await api.inject({
      method: 'POST',
      url: `/appeals/${appeal.id}/transitions`,
      headers: { authorization: `Bearer ${manager.token}` },
      payload: { status: 'cancelled' },
    })
    expect(managerCancel.statusCode).toBe(403)

    const started = await api.inject({
      method: 'POST',
      url: `/appeals/${appeal.id}/transitions`,
      headers: { authorization: `Bearer ${manager.token}` },
      payload: { status: 'in_progress', comment: 'Сантехник назначен на завтра' },
    })
    expect(started.statusCode).toBe(200)
    const inbox = await api.inject({
      method: 'GET',
      url: '/appeals?status=in_progress',
      headers: { authorization: `Bearer ${manager.token}` },
    })
    expect(inbox.json()).toMatchObject({ items: [{ id: appeal.id, status: 'in_progress' }] })

    const done = await api.inject({
      method: 'POST',
      url: `/appeals/${appeal.id}/transitions`,
      headers: { authorization: `Bearer ${manager.token}` },
      payload: { status: 'resolved', comment: 'Стояк заменён, потолок высушен' },
    })
    expect(done.statusCode).toBe(200)
    const seen = await api.inject({
      method: 'GET',
      url: `/appeals/${appeal.id}`,
      headers: { authorization: `Bearer ${resident.token}` },
    })
    expect(JSON.stringify(seen.json())).toContain('Стояк заменён')

    const again = await api.inject({
      method: 'POST',
      url: `/appeals/${appeal.id}/transitions`,
      headers: { authorization: `Bearer ${manager.token}` },
      payload: { status: 'resolved', comment: 'Повтор' },
    })
    expect(again.statusCode).toBe(409)

    const second = await api.inject({
      method: 'POST',
      url: '/appeals',
      headers: { authorization: `Bearer ${borisToken}` },
      payload: { ...appealBody, title: 'Тёмная лестница' },
    })
    const secondId = (second.json() as AppealCard).id
    const cancelled = await api.inject({
      method: 'POST',
      url: `/appeals/${secondId}/transitions`,
      headers: { authorization: `Bearer ${borisToken}` },
      payload: { status: 'cancelled' },
    })
    expect(cancelled.statusCode).toBe(200)
    expect(cancelled.json()).toMatchObject({ appeal: { status: 'cancelled' } })

    const stranger = await prisma.user.create({
      data: {
        email: `stranger-${stamp}@appeal-test.local`,
        passwordHash,
        displayName: 'Гость дома',
        role: 'user',
      },
    })
    const strangerSession = await bearer(stranger.email, password)
    const noHouse = await api.inject({
      method: 'GET',
      url: '/appeals',
      headers: { authorization: `Bearer ${strangerSession.token}` },
    })
    expect(noHouse.statusCode).toBe(404)
    expect(noHouse.json()).toMatchObject({ error: 'NO_COMMUNITY' })

    const missing = await api.inject({
      method: 'GET',
      url: '/appeals/11111111-2222-4333-8444-555555555555',
      headers: { authorization: `Bearer ${resident.token}` },
    })
    expect(missing.statusCode).toBe(404)

    const rejection = await api.inject({
      method: 'POST',
      url: '/appeals',
      headers: { authorization: `Bearer ${resident.token}` },
      payload: { ...appealBody, title: 'Просьба отклонить' },
    })
    expect(rejection.statusCode).toBe(200)
    const rejectionId = (rejection.json() as AppealCard).id
    const shortReject = await api.inject({
      method: 'POST',
      url: `/appeals/${rejectionId}/transitions`,
      headers: { authorization: `Bearer ${manager.token}` },
      payload: { status: 'rejected', comment: 'ок' },
    })
    expect(shortReject.statusCode).toBe(400)
    expect(shortReject.json()).toMatchObject({ error: 'COMMENT_REQUIRED' })
    const rejected = await api.inject({
      method: 'POST',
      url: `/appeals/${rejectionId}/transitions`,
      headers: { authorization: `Bearer ${manager.token}` },
      payload: { status: 'rejected', comment: 'Работы не требуются, обращение закрыто' },
    })
    expect(rejected.statusCode).toBe(200)
    expect(rejected.json()).toMatchObject({ appeal: { status: 'rejected' } })
    const seenRejection = await api.inject({
      method: 'GET',
      url: `/appeals/${rejectionId}`,
      headers: { authorization: `Bearer ${resident.token}` },
    })
    expect(JSON.stringify(seenRejection.json())).toContain('Работы не требуются, обращение закрыто')
    const rejectAgain = await api.inject({
      method: 'POST',
      url: `/appeals/${rejectionId}/transitions`,
      headers: { authorization: `Bearer ${manager.token}` },
      payload: { status: 'in_progress', comment: 'Открываю снова' },
    })
    expect(rejectAgain.statusCode).toBe(409)
    expect(rejectAgain.json()).toMatchObject({ error: 'INVALID_TRANSITION' })

    const otherCreated = await api.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: {
        email: `other-${stamp}@appeal-test.local`,
        displayName: 'Глеб',
        sections: [
          { section: 'communities', access: 'full' },
          { section: 'appeals', access: 'full' },
        ],
      },
    })
    expect(otherCreated.statusCode).toBe(200)
    const otherPassword = (otherCreated.json() as { password: string }).password
    const other = await bearer(`other-${stamp}@appeal-test.local`, otherPassword)
    const otherHouse = await api.inject({
      method: 'POST',
      url: '/communities',
      headers: { authorization: `Bearer ${other.token}` },
      payload: { name: `Дом ${stamp} чужой`, address: 'ул. Чужая, 2' },
    })
    expect(otherHouse.statusCode).toBe(200)
    const foreignList = await api.inject({
      method: 'GET',
      url: '/appeals',
      headers: { authorization: `Bearer ${other.token}` },
    })
    expect(foreignList.statusCode).toBe(200)
    expect(foreignList.json()).toMatchObject({ items: [] })
    const foreignCard = await api.inject({
      method: 'GET',
      url: `/appeals/${appeal.id}`,
      headers: { authorization: `Bearer ${other.token}` },
    })
    expect(foreignCard.statusCode).toBe(404)
    expect(foreignCard.json()).toMatchObject({ error: 'NOT_FOUND' })

    const emptyCreated = await api.inject({
      method: 'POST',
      url: '/staff/managers',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: {
        email: `empty-${stamp}@appeal-test.local`,
        displayName: 'Нуль',
        sections: [{ section: 'appeals', access: 'full' }],
      },
    })
    expect(emptyCreated.statusCode).toBe(200)
    const emptyPassword = (emptyCreated.json() as { password: string }).password
    const empty = await bearer(`empty-${stamp}@appeal-test.local`, emptyPassword)
    const emptyList = await api.inject({
      method: 'GET',
      url: '/appeals',
      headers: { authorization: `Bearer ${empty.token}` },
    })
    expect(emptyList.statusCode).toBe(404)
    expect(emptyList.json()).toMatchObject({ error: 'NO_COMMUNITY' })
    const emptyCard = await api.inject({
      method: 'GET',
      url: `/appeals/${appeal.id}`,
      headers: { authorization: `Bearer ${empty.token}` },
    })
    expect(emptyCard.statusCode).toBe(404)
    expect(emptyCard.json()).toMatchObject({ error: 'NO_COMMUNITY' })

    await api.close()
  })
})
