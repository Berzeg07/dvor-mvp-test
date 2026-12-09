const MESSAGES: Record<string, string> = {
  INVITE_INVALID: 'Код приглашения не действует',
  EMAIL_TAKEN: 'Такая почта уже занята',
  VALIDATION_ERROR: 'Проверьте поля формы',
  INVALID_CREDENTIALS: 'Неверная почта или пароль',
  ACCOUNT_DISABLED: 'Учётная запись отключена',
  NO_COMMUNITY: 'Вы ещё не в сообществе',
  NOT_FOUND: 'Обращение не найдено',
  FORBIDDEN: 'Это действие недоступно',
  INVALID_TRANSITION: 'Такой переход статуса недоступен',
  COMMENT_REQUIRED: 'Напишите, что произошло',
}

export function residentErrorText(code: string): string {
  return MESSAGES[code] ?? 'Не удалось выполнить запрос'
}
