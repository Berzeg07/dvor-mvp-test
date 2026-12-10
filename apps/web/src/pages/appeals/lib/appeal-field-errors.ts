import { CreateAppealSchema, type AppealCategory } from '@dvor/shared'

export type AppealField = 'title' | 'body' | 'place'

const MESSAGES: Record<AppealField, string> = {
  title: 'Заголовок от 3 до 120 символов',
  body: 'Что случилось: от 10 до 2000 символов',
  place: 'Номер дома и квартиры: от 2 до 120 символов',
}

function isField(value: unknown): value is AppealField {
  return value === 'title' || value === 'body' || value === 'place'
}

export function appealFieldErrors(input: {
  category: AppealCategory
  title: string
  body: string
  place: string
}): Partial<Record<AppealField, string>> {
  const parsed = CreateAppealSchema.safeParse(input)
  if (parsed.success) return {}
  const errors: Partial<Record<AppealField, string>> = {}
  for (const issue of parsed.error.issues) {
    const key = issue.path[0]
    if (isField(key) && !errors[key]) errors[key] = MESSAGES[key]
  }
  return errors
}
