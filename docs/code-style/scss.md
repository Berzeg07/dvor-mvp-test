# SCSS

Клиенты `apps/web` и `apps/admin` держат стили в `src/assets/scss`. Шрифты с внешнего CDN не подключаем.

Правило для компонентов: `.cursor/rules/scss-bem-nesting.mdc`.

## Структура

```
src/assets/scss/
  _functions.scss      # to-rem()
  index.scss           # @forward → Vite additionalData
  common.scss          # reset и база, import в main.ts
  vars/                # цвета, отступы, типографика
  helpers/             # миксины брейкпоинтов
  vendors/             # reset
  utils/               # .ui-skeleton и прочие утилиты
```

## Подключение

1. `import '@/assets/scss/common.scss'` в `app/main.ts`.
2. В компоненте: `<style scoped lang="scss">`.
3. Vite `additionalData`: `@use "@/assets/scss/index.scss" as *;`. Файлы внутри `assets/scss` в `additionalData` не попадают, чтобы не было цикла.

## Правила

- Цвета и отступы берутся из `vars/`.
- Размеры — `to-rem()`. Сырой `px` остаётся только у линии в 1px.
- Медиазапросы в компоненте — только `@include mobile`, `@include tablet` и соседние миксины из `helpers`. Сырой `@media (max-width: …)` в SFC не пишется.
- Вложенность держим неглубокой.
- Палитра сейчас нейтральная тёмная. Смена бренда делается токенами в `vars/`, а не разовыми цветами в экране.

## BEM

Один корень блока. Элементы — `&__`, модификаторы — `&--`. Плоские `.block__el` подряд не пишем.

```scss
.home-page {
  &__title {
    color: $color-text;
  }

  &__title--muted {
    color: $color-muted;
  }
}
```

Имя блока совпадает с компонентом в kebab-case: `.appeal-detail`, `.appeal-timeline`. Класс BEM и имя Vue-компонента `Ui*` — разные вещи: примитив может иметь класс `.ui-button`.

## Скелетон

Пока блок ждёт данные, показывается `UiSkeleton` (класс утилит — `.ui-skeleton`). Надпись «Загрузка…» вместо скелетона не используется.
