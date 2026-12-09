# Monorepo

pnpm workspaces. Контракты — в `@dvor/shared`, чтобы кабинет жителя, кабинет управляющего и API не расходились.

## Структура

```
dvor/
├── apps/
│   ├── web/                 # @dvor/web — житель :5382
│   ├── admin/               # @dvor/admin — управляющий :5383
│   ├── server/              # @dvor/server — Fastify :4201
│   └── worker/              # @dvor/worker — idle
├── packages/
│   └── shared/              # @dvor/shared — Zod
├── docs/
├── docker-compose.yml       # проект Compose: dvor
└── package.json
```

На клиентах слои FSD: `app` → `pages` → `widgets` → `features` → `entities` → `shared`. Подробнее: [fsd.md](../frontend/fsd.md).

## Пакеты

| Пакет | Папка | Роль |
| ----- | ----- | ---- |
| `@dvor/web` | `apps/web` | Кабинет жителя |
| `@dvor/admin` | `apps/admin` | Кабинет управляющего |
| `@dvor/server` | `apps/server` | API |
| `@dvor/worker` | `apps/worker` | Фон |
| `@dvor/shared` | `packages/shared` | Контракты |

Зависимость: `"@dvor/shared": "workspace:*"`.

## Команды

| Команда | Назначение |
| ------- | ---------- |
| `pnpm start` | Postgres, Redis, миграции, seed, затем `pnpm dev` |
| `pnpm dev` | API, дождаться `/health`, затем оба клиента |
| `pnpm dev:web` / `dev:admin` / `dev:server` / `dev:worker` | по отдельности |
| `pnpm docker:up` / `docker:down` | Postgres и Redis этой копии |
| `pnpm db:migrate` / `db:migrate:deploy` / `db:seed` | Prisma через корневой `.env` |
| `pnpm typecheck` / `test` / `lint` / `format` | качество |
| `pnpm build` | сборка всех пакетов |

Фильтр: `pnpm --filter @dvor/server test`.

## Порты

| Что | Хост | В контейнере |
| --- | ---- | ------------ |
| Кабинет жителя | 5382 | — |
| Кабинет управляющего | 5383 | — |
| API | 4201 | — |
| Postgres | 5542 | 5432 |
| Redis | 6489 | 6379 |

Контейнеры: `dvor-postgres`, `dvor-redis`. Тома: `dvor_pg_data`, `dvor_redis_data`. База, пользователь и пароль локально: `dvor`.

Эти номера не занимают порты стартера (`5282`, `5283`, `4101`, `5442`, `6389`) и обычные `5432` / `6379`.

CI на GitHub поднимает Postgres и Redis как сервисы раннера на `5432` и `6379`. Это порты job, не локальной машины. Учётка там тоже `dvor`.
