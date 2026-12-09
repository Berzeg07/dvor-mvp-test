# Стек

## Зафиксировано

| Слой | Технология |
| ---- | ---------- |
| Кабинет жителя | Vue 3 + Vite + TypeScript, `apps/web` |
| Кабинет управляющего | Vue 3 + Vite + TypeScript, отдельное приложение `apps/admin` |
| UI kit | Vuetify 3 + свои примитивы **`Ui*`** |
| Стили | SCSS: BEM, `to-rem()`, миксины брейкпоинтов |
| Клиент | Feature-Sliced Design, Pinia, vue-router |
| API | Fastify 5, один процесс, модули в `apps/server/src/modules` |
| Валидация | Zod в `@dvor/shared` |
| ORM | Prisma 6 |
| БД | PostgreSQL 16 |
| Старт API | Redis 7 + `ioredis` (очередь в прототипе не используется) |
| Аккаунт | JWT (`@fastify/jwt`) + bcrypt + refresh в Postgres |
| Лимиты | `@fastify/rate-limit` |
| CORS / Helmet | `@fastify/cors`, `@fastify/helmet` в production |
| Воркер | отдельный пакет `@dvor/worker`, в прототипе idle |
| Локальная инфра | Docker Compose, проект `dvor` |
| Monorepo | pnpm workspaces, Node ≥ 22, pnpm 9 |
| Качество | ESLint 9 flat, Prettier, Vitest, GitHub Actions |

Версии-ориентир: Vue 3.5+, Vite 6, Fastify 5, Prisma 6, Zod 3.

## Вне прототипа

| Технология | Почему её нет в этом этапе |
| ---------- | -------------------------- |
| WebSocket | Ход обращения приходит при открытии карточки и обновлении списка |
| Nuxt / публичный сайт | Прототипу не нужна отдельная витрина |
| Очередь и джобы | Смена статуса выполняется в HTTP-запросе |
| Оплата, пуши, файлы | В контур обращений не входят |
