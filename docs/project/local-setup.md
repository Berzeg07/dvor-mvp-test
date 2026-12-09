# Локальный запуск

## Требования

Node.js ≥ 22, pnpm 9, Docker Desktop.

## Шаги

Короткая инструкция с учётками и адресами — в [корневом README](../../README.md).

Windows:

```powershell
Copy-Item .env.example .env
pnpm install
pnpm start
```

macOS и Linux:

```bash
cp .env.example .env
pnpm install
pnpm start
```

`pnpm start` при отсутствии `.env` копирует пример, поднимает Postgres и Redis, дожидается их health, генерирует клиент Prisma, применяет миграции, сеет демо-дом и запускает API, кабинет жителя и кабинет сотрудников. `pnpm dev` — только приложения, база уже должна быть жива.

## Адреса

| | |
| --- | --- |
| Кабинет жителя | http://localhost:5382/login |
| Кабинет управляющего | http://localhost:5383/login |
| API | http://localhost:4201/health |
| Postgres | `localhost:5542`, база `dvor`, пользователь `dvor` |
| Redis | `localhost:6489` |

Платформенный seed:

| | |
| --- | --- |
| Email | `admin@dvor.local` |
| Пароль | `admin12345` |
| Роль платформы | `admin` |

Дома у этого аккаунта нет. Демо-дом «ЖК Северный», ул. Северная, 10, и учётки жителя с управляющим создаёт тот же `pnpm db:seed`. Код приглашения печатается в лог. Пароли — в [mvp-scope](../design/mvp-scope.md#демо-данные).

В dev браузер ходит на порт Vite. Прокси `/auth` и `/health` смотрит на `:4201`.

## Контейнеры

`dvor-postgres` и `dvor-redis`, тома `dvor_pg_data` и `dvor_redis_data`, проект Compose `dvor`. Их можно держать одновременно со стартером и с другими локальными Postgres на `5432`.

## Если не стартует

| Симптом | Куда смотреть |
| ------- | ------------- |
| API не дожидается health | `pnpm start` или отдельно `pnpm docker:up`, затем `pnpm db:generate`, `pnpm db:migrate:deploy` и `pnpm db:seed` |
| Redis fail на старте | контейнер `dvor-redis`, `REDIS_URL` с портом `6489` |
| Порт занят | кто слушает `5382`, `5383`, `4201`, `5542`, `6489` |
| Prisma смотрит не в ту базу | в shell не должен висеть чужой `DATABASE_URL`; команды только `pnpm db:*` |

Prisma Studio: `pnpm --filter @dvor/server db:studio`.
