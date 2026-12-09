import { AuthRegisterSchema } from '@dvor/shared'

export type RegisterField = 'displayName' | 'email' | 'password' | 'inviteCode'

const MESSAGES: Record<RegisterField, string> = {
  displayName: 'Имя от 2 до 80 символов',
  email: 'Укажите корректную почту',
  password: 'Пароль от 8 символов',
  inviteCode: 'Укажите код приглашения',
}

function isField(value: unknown): value is RegisterField {
  return value === 'displayName' || value === 'email' || value === 'password' || value === 'inviteCode'
}

export function registerFieldErrors(input: Record<RegisterField, string>): Partial<Record<RegisterField, string>> {
  const parsed = AuthRegisterSchema.safeParse(input)
  if (parsed.success) return {}
  const errors: Partial<Record<RegisterField, string>> = {}
  for (const issue of parsed.error.issues) {
    const key = issue.path[0]
    if (isField(key) && !errors[key]) errors[key] = MESSAGES[key]
  }
  return errors
}

export function registerServerField(code: string): RegisterField | null {
  if (code === 'EMAIL_TAKEN') return 'email'
  if (code === 'INVITE_INVALID') return 'inviteCode'
  return null
}
