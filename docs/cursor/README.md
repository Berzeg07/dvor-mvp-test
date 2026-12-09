# Cursor — `docs/cursor/`

Правила агента лежат в `.cursor/rules/`. Этот файл только перечисляет их, чтобы документация и правила не жили врозь.

| Правило                 | О чём                                           |
| ----------------------- | ----------------------------------------------- |
| `system-analysis.mdc`   | Сначала решение и спека, потом шаг среза        |
| `modular-monolith.mdc`  | Как устроен модуль сервера                      |
| `fsd-architecture.mdc`  | Слои клиентов                                   |
| `ui-kit.mdc`            | Примитивы `Ui*` и скелетон                      |
| `scss-bem-nesting.mdc`  | BEM, `to-rem`, миксины                          |
| `max-test-coverage.mdc` | Какие тесты обязательны                         |
| `prisma-env.mdc`        | База только через `pnpm db:*` и корневой `.env` |
| `new-task-workflow.mdc` | Узкий diff, тесты, линтер, typecheck            |
| `after-feature-checks`  | Скилл: после фичи тесты, ESLint и typecheck     |

Порядок документов фичи подробнее в `system-analysis.mdc`. Карта папок — в [корневом индексе](../README.md).
