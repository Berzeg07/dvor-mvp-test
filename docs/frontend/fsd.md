# Feature-Sliced Design

FSD применяется в `apps/web` и `apps/admin`. Правило: `.cursor/rules/fsd-architecture.mdc`.

## Слои

Сверху вниз: `app` → `pages` → `widgets` → `features` → `entities` → `shared`.

| Слой | Назначение | Сейчас | В прототипе |
| ---- | ---------- | ------ | ----------- |
| `app` | bootstrap, Pinia, router, Vuetify | `main.ts`, providers | те же провайдеры |
| `pages` | экран с URL | `login`, `home`, `access`, `communities` | регистрация жителя, список, карточка |
| `widgets` | крупный блок экрана | пока нет | список обращений, лента |
| `features` | действие человека | пока нет | создать обращение, сменить статус, создать дом |
| `entities` | сущность, API, store | `session` | `community`, `appeal` |
| `shared` | UI-kit, http, config | `UiButton`, `UiSkeleton`, `http.ts` | форматтеры статуса и даты |

## Импорты

Слой импортирует только более нижние. Публичный API слайса — `index.ts`.

Запрещено: `pages` → `pages`, `shared` → `entities` / `features` / `pages` / `widgets`, `widgets` → `pages`.

`apps/web` не импортирует `apps/admin` и наоборот. Одинаковый DTO берётся из `@dvor/shared`. Одинаковая чистая функция, если она появится в двух клиентах, дублируется в каждом `shared/lib` либо поднимается в `@dvor/shared`, если в ней нет Vue.

## Куда класть контур дома

Кабинет жителя:

| Что | Куда |
| --- | ---- |
| `/`, `/register`, `/appeals/new`, `/appeals/:id` | `pages/...` |
| Список и лента | `widgets/appeal-list`, `widgets/appeal-timeline` |
| Форма создания и отмена | `features/create-appeal`, `features/cancel-appeal` |
| Запросы и store | `entities/appeal`, `entities/community` |

Кабинет управляющего:

| Что | Куда |
| --- | ---- |
| Входящие, `/community`, карточка | `pages/...` |
| Форма дома и выпуск кода | `features/create-community`, `features/rotate-invite` |
| Смена статуса | `features/transition-appeal` |
| Запросы | свои `entities/appeal` и `entities/community` |

Страница собирает маршрут и вызывает feature. Запрос к API живёт в `entities/*/api`, не в `pages`.

## UI-kit

Примитивы: `shared/ui/{slice}/ui/Ui*.vue` и `index.ts`. Префикс `Ui` только у примитивов. Страницы и виджеты называются по смыслу: `AppealDetailPage`, `AppealTimeline`.

Сейчас есть `UiButton` и `UiSkeleton`. Новая кнопка экрана использует `UiButton`. Правило: `.cursor/rules/ui-kit.mdc`.

## Стили

Токены и миксины — `src/assets/scss/`. Стили экрана — `<style scoped lang="scss">`. Vite подмешивает `@use "@/assets/scss/index.scss" as *`.

BEM, `to-rem()`, брейкпоинты только миксинами: [scss.md](../code-style/scss.md).
