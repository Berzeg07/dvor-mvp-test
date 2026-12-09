<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  APPEAL_CATEGORY_LABELS,
  APPEAL_STATUS_LABELS,
  type AppealDetail,
  type AppealStatus,
} from '@dvor/shared'
import { fetchAppeal, transitionAppeal } from '@/entities/appeal'
import { residentErrorText } from '@/shared/lib/resident-error-text'
import { UiButton } from '@/shared/ui/button'
import { UiSkeleton } from '@/shared/ui/skeleton'
import { ResidentLayout } from '@/widgets/resident-layout'

const route = useRoute()
const detail = ref<AppealDetail | null>(null)
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')

function statusText(status: AppealStatus | null) {
  return status ? APPEAL_STATUS_LABELS[status] : ''
}

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    detail.value = await fetchAppeal(String(route.params.id))
  } catch (error) {
    errorMessage.value = residentErrorText(error instanceof Error ? error.message : '')
  } finally {
    loading.value = false
  }
}

async function cancel() {
  saving.value = true
  errorMessage.value = ''
  try {
    detail.value = await transitionAppeal(String(route.params.id), 'cancelled')
  } catch (error) {
    errorMessage.value = residentErrorText(error instanceof Error ? error.message : '')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <ResidentLayout>
    <UiSkeleton v-if="loading" height="8rem" />
    <v-alert v-else-if="errorMessage && !detail" type="error" density="compact">{{ errorMessage }}</v-alert>
    <article v-else-if="detail">
      <h1>{{ detail.appeal.title }}</h1>
      <p>{{ APPEAL_CATEGORY_LABELS[detail.appeal.category] }} · {{ APPEAL_STATUS_LABELS[detail.appeal.status] }}</p>
      <p>{{ detail.appeal.body }}</p>
      <p>{{ detail.appeal.place }}</p>
      <UiButton
        v-if="detail.appeal.status === 'new'"
        :loading="saving"
        @click="cancel"
      >
        Отменить
      </UiButton>
      <v-alert v-if="errorMessage" class="mt-4" type="error" density="compact">{{ errorMessage }}</v-alert>
      <h2>Лента</h2>
      <ol class="feed">
        <li v-for="event in detail.events" :key="event.id">
          <strong>{{ event.actor.displayName }}</strong>
          <span v-if="event.type === 'created'"> создано обращение</span>
          <span v-else> сменил статус на «{{ statusText(event.toStatus) }}»</span>
          <p v-if="event.comment">{{ event.comment }}</p>
        </li>
      </ol>
    </article>
  </ResidentLayout>
</template>

<style scoped lang="scss">
.feed {
  display: grid;
  gap: to-rem(12);
  margin: 0;
  padding-left: to-rem(18);
}
</style>
