# Качество кода

## ESLint и Prettier

- Flat config: корневой `eslint.config.js` (TypeScript и Vue).
- Prettier: `.prettierrc`.
- Команды: `pnpm lint`, `pnpm lint:fix`, `pnpm format`, `pnpm format:check`.

## Правило фичи

Новая фича или смена контракта закрывается в одном изменении вместе с тремя вещами:

1. Спека в `docs/specs/`, если меняется поведение, поле или код ошибки. Продуктовое правило, которого ещё не было, сначала попадает в `docs/design/decisions.md`.
2. Тесты по чеклисту ниже.
3. `pnpm typecheck` затронутых пакетов.

Покрытие шире одного счастливого пути: кривое тело, `401`, отказ по роли, чужой id, повторный переход. Чеклист агента: `.cursor/rules/max-test-coverage.mdc`.

| Что изменилось | Куда тест |
| -------------- | --------- |
| Zod / код ошибки | `packages/shared/src/*.test.ts` |
| HTTP | `apps/server/src/modules/**/*.routes.test.ts` |
| Клиентский API и чистые функции | `entities/*/api/*.test.ts`, `shared/**/*.test.ts` |
| Новый префикс прокси | оба `vite.api-prefixes.ts` и smoke |

Экран без новой логики может обойтись без теста. Typecheck обязателен.

Route-тест не замечает дыру в прокси: браузер ходит на `:5382` или `:5383`, а `app.inject` бьёт в Fastify напрямую. Поэтому префикс проверяется отдельным smoke.

## Тесты

Vitest в каждом пакете. Запуск всего: `pnpm test`. Один пакет: `pnpm --filter @dvor/server test`.

Серверные тесты читают корневой `.env` (`apps/server/vitest.setup.ts`). Если переменная не задана, подставляются хост `5542` и база `dvor`, а не чужой Postgres на `5432`.

## CI

`.github/workflows/ci.yml`: install → lint → format:check → `ci:prepare` → typecheck → test → seed.

Сервисы job — Postgres и Redis на портах раннера `5432` и `6379`, учётка `dvor`. Это не локальные порты `5542` и `6489`.

## Перед тем как считать задачу готовой

1. Спека и код говорят одно и то же.
2. `pnpm typecheck` зелёный у затронутых пакетов.
3. Новые route-тесты зелёные.
4. Новый префикс API есть и у web, и у admin.
