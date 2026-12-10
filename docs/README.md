# Документация Двора

Прототип сервиса для жителей и управляющих. Файлы разложены по папкам. Этот индекс — карта разделов. В каждой папке свой `README.md`.

Исходное ТЗ лежит в `tz/tz.pdf`. В работу взят один замкнутый контур, а не весь перечень возможностей из задания.

## Как работать — `guide/`

Инструкция по текущему MVP простым языком: управляющий, дом, ссылка, житель, обращение. Оглавление — [guide/README.md](./guide/README.md).

- [С начала и по порядку](./guide/mvp.md)

## Дизайн продукта — `design/`

Граница MVP и зафиксированные решения. Оглавление — [design/README.md](./design/README.md).

- [MVP — сообщество и обращения](./design/mvp-scope.md)
- [Решения](./design/decisions.md)

## Спеки фич — `specs/`

Системная аналитика: карточка, сценарий, API, модель данных, безопасность. Шаблон и оглавление — [specs/README.md](./specs/README.md).

## Срезы кодинга — `dev/`

Очередь реализации. Оглавление — [dev/README.md](./dev/README.md).

- [Срезы](./dev/coding-slices/README.md)

## Проект — `project/`

Стек, архитектура, monorepo, данные, запуск. Оглавление — [project/README.md](./project/README.md).

- [Стек](./project/stack.md)
- [Архитектура](./project/architecture.md)
- [Monorepo](./project/monorepo.md)
- [Данные](./project/data.md)
- [Shared / Zod](./project/shared-protocol.md)
- [Локальный запуск](./project/local-setup.md)

## Фронтенд — `frontend/`

Кабинет жителя и кабинет управляющего, Feature-Sliced Design. Оглавление — [frontend/README.md](./frontend/README.md).

- [Клиенты](./frontend/client.md)
- [FSD](./frontend/fsd.md)

## Бэкенд — `backend/`

Модульный монолит Fastify, кабинет сотрудников, воркер. Оглавление — [backend/README.md](./backend/README.md).

- [Сервер](./backend/server.md)
- [Кабинет сотрудников](./backend/admin.md)
- [Воркер](./backend/worker.md)

## Журнал чата — `chat/`

Запросы и ответы, из которых собран этот прототип. Оглавление — [chat/README.md](./chat/README.md).

- [9 декабря 2026](./chat/2026-12-09.md)

## Проверка — `qa/`

Ручной чеклист текущего контура. Оглавление — [qa/README.md](./qa/README.md).

- [Чеклист QA](./qa/manual-checklist.md)

## Кодстайл и качество — `code-style/`

SCSS, ESLint, Prettier, тесты, CI. Оглавление — [code-style/README.md](./code-style/README.md).

- [SCSS](./code-style/scss.md)
- [Качество кода](./code-style/quality.md)

## Cursor — `cursor/`

Правила агента в этом репозитории. Оглавление — [cursor/README.md](./cursor/README.md).
