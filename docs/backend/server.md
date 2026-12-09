# Сервер

Пакет `@dvor/server`. Один процесс Fastify 5. Модули регистрируются в `src/app.ts`. Правило границ: [architecture](../project/architecture.md#модульный-монолит) и `.cursor/rules/modular-monolith.mdc`.

## Стек

Fastify, Prisma, Redis, JWT, rate limit. WebSocket нет. Долгая работа не вешается на обработчик запроса; в прототипе такой работы нет.

## Методы, которые уже есть

| Метод | Путь | Кто | Ответ |
| ----- | ---- | --- | ----- |
| GET | `/health` | гость | `{ ok: true, service: "dvor-server" }` |
| POST | `/auth/login` | гость | сессия |
| POST | `/auth/refresh` | гость | новая пара токенов |
| POST | `/auth/logout` | JWT | `204`, тела нет |
| GET | `/auth/me` | JWT | `user` |
| GET | `/staff/me` | сотрудник | разделы и флаг конфигуратора |
| GET | `/staff/managers` | суперадмин | список сотрудников |
| POST | `/staff/managers` | суперадмин | карточка и одноразовый пароль |
| PATCH | `/staff/managers/:id` | суперадмин | правка имени, статуса, разделов |
| POST | `/staff/managers/:id/reset-password` | суперадмин | новый пароль |
| DELETE | `/staff/managers/:id` | суперадмин | `204` |
| GET | `/communities` | раздел «Сообщества» | `{ items }` |
| GET | `/communities/:id` | раздел «Сообщества» | дом и жители |
| PATCH | `/communities/:id` | полный доступ | название, адрес, у суперадмина управляющий |
| POST | `/communities` | полный доступ | дом и ссылка |
| POST | `/auth/register` | гость с кодом | сессия и членство жителя |
| POST | `/communities/:id/invites` | полный доступ | новая ссылка |
| GET | `/appeals` | член дома | свои или входящие дома |
| POST | `/appeals` | член дома | обращение `new` |
| GET | `/appeals/:id` | автор или управляющий дома | карточка и лента |
| POST | `/appeals/:id/transitions` | автор или управляющий | новый статус и событие |

Ошибки: `INVALID_CREDENTIALS` (401), `ACCOUNT_DISABLED` (403), `UNAUTHORIZED` (401), `VALIDATION_ERROR` (400, с `details`), `INVITE_INVALID` (400), `COMMENT_REQUIRED` (400), `REFRESH_INVALID` / `REFRESH_EXPIRED` / `REFRESH_REVOKED` (401), `RATE_LIMITED` (429), `FORBIDDEN` (403), `EMAIL_TAKEN` (409), `TRANSFER_REQUIRED` (409, с `communities`), `INVALID_TRANSITION` (409), `NOT_FOUND` (404), `NO_COMMUNITY` (404), `USER_NOT_FOUND` (404), `MANAGER_INVALID` (400).

Схемы: `@dvor/shared`.

Контракт ещё не закрытых частей:

| Модуль | Спека | Префикс |
| ------ | ----- | ------- |
| `modules/auth` | [auth](../specs/auth.md) | `/auth` — добавится `POST /auth/register` |
| `modules/staff` | [access](../specs/access.md) | `/staff` |
| `modules/communities` | [community](../specs/community.md) | `/communities` |
| `modules/appeals` | [appeals](../specs/appeals.md) | `/appeals` |

Ошибка модуля — класс с `statusCode` и `code`. `routes` переводят её в `{ error: code }`. Человек в `routes` не вычисляет, можно ли сменить статус.

## Модули сейчас

| Путь | Роль |
| ---- | ---- |
| `modules/health` | `GET /health` |
| `modules/auth` | login, refresh, logout, me |
| `modules/staff` | конфигуратор доступа |
| `modules/communities` | дома и ссылки приглашения |
| `modules/appeals` | обращения и лента |
| `lib/prisma.ts` | клиент Prisma |
| `lib/redis.ts` | ioredis, connect на старте |
| `lib/refresh-token.ts` | выпуск, rotate, гашение |
| `config/env.ts` | env через Zod |

Тесты: `pnpm --filter @dvor/server test`.

- `health.routes.test.ts` не требует живую базу для самого assert, но setup поднимает `DATABASE_URL` из `.env`.
- `auth.routes.test.ts` пишет временного пользователя в Postgres.

## Лимиты

Глобальный лимит — `RATE_LIMIT_MAX` и `RATE_LIMIT_TIME_WINDOW_MS`. Методы аккаунта, регистрации и `POST /communities/join` — отдельный `AUTH_RATE_LIMIT_*`. В `development` лимит ослаблен в `app.ts`.

## Env

Корневой `.env`: `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `SERVER_PORT` (`4201`), `CORS_ORIGIN` (оба кабинета), `SUPERADMIN_*`. Разбор — `config/env.ts`. Локальные адреса: [local-setup](../project/local-setup.md).
