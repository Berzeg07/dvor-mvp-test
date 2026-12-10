<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  APPEAL_CATEGORY_LABELS,
  APPEAL_STATUSES,
  APPEAL_STATUS_LABELS,
  type Appeal,
  type AppealStatus,
} from '@dvor/shared'
import { fetchAppeals } from '@/entities/appeal'
import { residentErrorText } from '@/shared/lib/resident-error-text'
import { UiSkeleton } from '@/shared/ui/skeleton'
import { ResidentLayout } from '@/widgets/resident-layout'

const items = ref<Appeal[]>([])
const status = ref<AppealStatus | ''>('')
const loading = ref(true)
const errorMessage = ref('')
const statuses = [
  { title: 'Все', value: '' as const },
  ...APPEAL_STATUSES.map((value) => ({ title: APPEAL_STATUS_LABELS[value], value })),
]

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await fetchAppeals(status.value)
    items.value = response.items
  } catch (error) {
    errorMessage.value = residentErrorText(error instanceof Error ? error.message : '')
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(status, load)
</script>

<template>
  <ResidentLayout>
    <div class="appeals-head">
      <div class="appeals-head__text">
        <h1>Мои обращения</h1>
        <p v-if="!loading && !errorMessage && !status && !items.length">
          Обращений пока нет. Создайте первое, если в доме что-то случилось.
        </p>
      </div>
      <RouterLink class="appeals-head__new" to="/appeals/new">Создать</RouterLink>
    </div>
    <div class="appeal-filters" role="group" aria-label="Статус">
      <button
        v-for="item in statuses"
        :key="item.value || 'all'"
        type="button"
        class="appeal-filters__item"
        :class="{ 'appeal-filters__item--active': status === item.value }"
        @click="status = item.value"
      >
        {{ item.title }}
      </button>
    </div>
    <v-alert v-if="errorMessage" type="error" density="compact">{{ errorMessage }}</v-alert>
    <UiSkeleton v-else-if="loading" height="6rem" />
    <p v-else-if="status && !items.length" class="appeal-list__empty">Обращений с этим статусом нет.</p>
    <ul v-else-if="items.length" class="appeal-list">
      <li v-for="item in items" :key="item.id">
        <RouterLink class="appeal-list__card" :to="`/appeals/${item.id}`">
          <span class="appeal-list__title">{{ item.title }}</span>
          <span class="appeal-list__status" :class="`appeal-list__status--${item.status}`">
            {{ APPEAL_STATUS_LABELS[item.status] }}
          </span>
          <span class="appeal-list__category">{{ APPEAL_CATEGORY_LABELS[item.category] }}</span>
        </RouterLink>
      </li>
    </ul>
  </ResidentLayout>
</template>

<style scoped lang="scss">
.appeals-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: to-rem(12);

  &__text {
    display: flex;
    flex-direction: column;
    gap: to-rem(4);

    h1,
    p {
      margin: 0;
    }

    h1 {
      font-size: to-rem(24);
      font-weight: 500;
    }
  }

  &__new {
    flex-shrink: 0;
    padding: to-rem(8) to-rem(16);
    border-radius: to-rem(4);
    background: $color-accent;
    color: #fff;
    text-decoration: none;
  }
}

.appeal-filters {
  display: flex;
  flex-wrap: wrap;
  gap: to-rem(8);
  margin-top: to-rem(16);

  &__item {
    padding: to-rem(6) to-rem(12);
    border: 1px solid $color-border;
    border-radius: to-rem(999);
    background: $color-surface;
    color: $color-text;
    cursor: pointer;

    &--active {
      border-color: $color-accent;
      background: $color-accent;
      color: #fff;
    }
  }
}

.appeal-list {
  display: grid;
  gap: to-rem(8);
  margin: to-rem(16) 0 0;
  padding: 0;
  list-style: none;

  &__empty {
    margin: to-rem(16) 0 0;
    color: $color-muted;
  }

  &__card {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: to-rem(4) to-rem(12);
    padding: to-rem(14) to-rem(16);
    border: 1px solid $color-border;
    border-radius: to-rem(8);
    background: $color-surface;
    color: $color-text;
    text-decoration: none;

    &:hover {
      border-color: $color-accent;
    }
  }

  &__title {
    font-weight: 600;
  }

  &__category {
    grid-column: 1 / -1;
    color: $color-muted;
    font-size: to-rem(14);
  }

  &__status {
    padding: to-rem(2) to-rem(8);
    border-radius: to-rem(999);
    font-size: to-rem(13);

    &--new {
      color: $color-accent;
      background: rgba(91, 141, 239, 0.16);
    }

    &--in_progress {
      color: #f0c14a;
      background: rgba(219, 166, 23, 0.16);
    }

    &--resolved {
      color: #6dce7a;
      background: rgba(0, 163, 42, 0.18);
    }

    &--rejected {
      color: #ef6b73;
      background: rgba(239, 107, 115, 0.16);
    }

    &--cancelled {
      color: $color-muted;
      background: rgba(154, 160, 166, 0.16);
    }
  }
}
</style>
