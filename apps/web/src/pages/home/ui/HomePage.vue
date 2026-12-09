<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { APPEAL_CATEGORY_LABELS, APPEAL_STATUS_LABELS, type Appeal } from '@dvor/shared'
import { fetchAppeals } from '@/entities/appeal'
import { residentErrorText } from '@/shared/lib/resident-error-text'
import { UiSkeleton } from '@/shared/ui/skeleton'
import { ResidentLayout } from '@/widgets/resident-layout'

const items = ref<Appeal[]>([])
const loading = ref(true)
const errorMessage = ref('')

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await fetchAppeals()
    items.value = response.items
  } catch (error) {
    errorMessage.value = residentErrorText(error instanceof Error ? error.message : '')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <ResidentLayout>
    <div class="appeals-head">
      <h1>Мои обращения</h1>
      <RouterLink class="appeals-head__new" to="/appeals/new">Создать</RouterLink>
    </div>
    <v-alert v-if="errorMessage" type="error" density="compact">{{ errorMessage }}</v-alert>
    <UiSkeleton v-else-if="loading" height="6rem" />
    <p v-else-if="!items.length">Обращений пока нет. Создайте первое, если в доме что-то случилось.</p>
    <ul v-else class="appeal-list">
      <li v-for="item in items" :key="item.id">
        <RouterLink class="appeal-list__card" :to="`/appeals/${item.id}`">
          <strong>{{ item.title }}</strong>
          <span>{{ APPEAL_CATEGORY_LABELS[item.category] }}</span>
          <span>{{ APPEAL_STATUS_LABELS[item.status] }}</span>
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

  h1 {
    margin: 0;
    font-size: to-rem(24);
    font-weight: 500;
  }

  &__new {
    color: inherit;
  }
}

.appeal-list {
  display: grid;
  gap: to-rem(8);
  margin: to-rem(16) 0 0;
  padding: 0;
  list-style: none;

  &__card {
    display: grid;
    gap: to-rem(4);
    padding: to-rem(12);
    border: 1px solid #2a2f3a;
    border-radius: to-rem(8);
    color: inherit;
    text-decoration: none;
  }
}
</style>
