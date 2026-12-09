const MESSAGES: Record<string, string> = {
  EMAIL_TAKEN: 'Такая почта уже занята',
  FORBIDDEN: 'Недостаточно прав',
  NOT_FOUND: 'Запись не найдена',
  TRANSFER_REQUIRED: 'Передайте сообщества другому управляющему',
  TRANSFER_TARGET_INVALID: 'Выберите действующего управляющего',
  ACCOUNT_DISABLED: 'Учётная запись отключена',
  VALIDATION_ERROR: 'Проверьте поля формы',
  INVALID_CREDENTIALS: 'Неверная почта или пароль',
  DUPLICATE_SECTION: 'Раздел указан дважды',
  NO_COMMUNITY: 'Сначала нужно сообщество',
  INVALID_TRANSITION: 'Такой переход статуса недоступен',
  COMMENT_REQUIRED: 'Напишите, что произошло',
  INVITE_INVALID: 'Код приглашения не действует',
  MANAGER_INVALID: 'Выберите действующего управляющего',
}

export function adminErrorText(code: string): string {
  return MESSAGES[code] ?? 'Не удалось выполнить запрос'
}
