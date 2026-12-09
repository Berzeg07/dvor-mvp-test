---
name: after-feature-checks
description: After each feature or behavior change, cover the new logic with tests, then run those tests, ESLint, and typecheck before reporting the task done. Use when implementing a feature, fixing behavior, changing an API, schema, or client logic, or finishing a coding task in this repository.
---

# Проверки после фичи

После каждой фичи покрывать тестами, прогонять линтеры и typecheck. Задачу не считать готовой, пока все три шага зелёные.

## Тесты

Покрыть новое поведение, не только счастливый путь: кривое тело, `401`, отказ по роли, чужой id, повтор и пустое состояние.

| Что изменилось                 | Куда                                              |
| ------------------------------ | ------------------------------------------------- |
| Zod и чистые функции контракта | `packages/shared/src/*.test.ts`                   |
| HTTP                           | `apps/server/src/modules/**/*.routes.test.ts`     |
| Клиентская логика              | `entities/*/api/*.test.ts`, `shared/**/*.test.ts` |
| Новый префикс API              | оба `vite.api-prefixes.ts` и smoke                |

Экран без новой логики может обойтись без теста.

Прогнать затронутые файлы, например `pnpm --filter @dvor/server exec vitest run src/modules/auth/auth.routes.test.ts`.

## Линтер

`pnpm exec eslint` по изменённым файлам. Если затронут весь пакет — `pnpm lint`.

## Typecheck

Только затронутые пакеты:

- `pnpm --filter @dvor/web typecheck`
- `pnpm --filter @dvor/admin typecheck`
- `pnpm --filter @dvor/server typecheck`
- `pnpm --filter @dvor/shared typecheck`
- `pnpm --filter @dvor/worker typecheck`

Если проверка упала, исправить и прогнать её снова. В отчёте назвать, что прошло.
