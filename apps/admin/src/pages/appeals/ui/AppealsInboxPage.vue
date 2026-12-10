<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { APPEAL_CATEGORY_LABELS, APPEAL_STATUSES, APPEAL_STATUS_LABELS, type Appeal, type AppealStatus } from '@dvor/shared'
import { fetchAppeals } from '@/entities/appeal'
import { adminErrorText } from '@/shared/lib/admin-error-text'

const router = useRouter()
const items = ref<Appeal[]>([])
const status = ref<AppealStatus | ''>('')
const loading = ref(false)
const errorMessage = ref('')
const statuses = [
  { title: 'Все', value: '' },
  ...APPEAL_STATUSES.map((value) => ({ title: APPEAL_STATUS_LABELS[value], value })),
]

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await fetchAppeals(status.value)
    items.value = response.items
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  } finally {
    loading.value = false
  }
}

function openRow(_event: unknown, row: { item: Appeal }) {
  void router.push(`/appeals/${row.item.id}`)
}

onMounted(load)
watch(status, load)
</script>

<template>
  <section class="appeals-page">
    <h1 class="admin-panel__page-title">Обращения</h1>
    <p class="appeals-page__hint">Входящие домов, где вы управляющий.</p>
    <v-select v-model="status" class="appeals-page__filter" label="Статус" :items="statuses" hide-details />
    <v-alert v-if="errorMessage" class="appeals-page__alert" type="error" density="compact">{{ errorMessage }}</v-alert>
    <v-data-table
      :headers="[
        { title: 'Обращение', key: 'title' },
        { title: 'Категория', key: 'category' },
        { title: 'Статус', key: 'status' },
        { title: 'Автор', key: 'author' },
      ]"
      :items="items"
      :loading="loading"
      item-value="id"
      @click:row="openRow"
    >
      <template #[`item.title`]="{ item }">
        <RouterLink class="admin-panel__link" :to="`/appeals/${item.id}`" @click.stop>
          {{ item.title }}
        </RouterLink>
      </template>
      <template #[`item.category`]="{ item }">{{ APPEAL_CATEGORY_LABELS[item.category] }}</template>
      <template #[`item.status`]="{ item }">{{ APPEAL_STATUS_LABELS[item.status] }}</template>
      <template #[`item.author`]="{ item }">{{ item.author.displayName }}</template>
    </v-data-table>
  </section>
</template>

<style scoped lang="scss">
.appeals-page {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: to-rem(12);

  &__hint {
    margin: 0;
  }

  &__filter {
    align-self: flex-start;
    width: to-rem(220);
    max-width: 100%;
  }

  &__alert {
    margin: 0;
  }
}
</style>
