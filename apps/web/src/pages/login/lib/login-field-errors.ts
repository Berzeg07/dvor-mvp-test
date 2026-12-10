import { AuthLoginSchema } from '@dvor/shared'

export type LoginField = 'email' | 'password'

const MESSAGES: Record<LoginField, string> = {
  email: 'Укажите корректную почту',
  password: 'Пароль от 8 символов',
}

function isField(value: unknown): value is LoginField {
  return value === 'email' || value === 'password'
}

export function loginFieldErrors(input: Record<LoginField, string>): Partial<Record<LoginField, string>> {
  const parsed = AuthLoginSchema.safeParse(input)
  if (parsed.success) return {}
  const errors: Partial<Record<LoginField, string>> = {}
  for (const issue of parsed.error.issues) {
    const key = issue.path[0]
    if (isField(key) && !errors[key]) errors[key] = MESSAGES[key]
  }
  return errors
}
