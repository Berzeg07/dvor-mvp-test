<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { APPEAL_CATEGORIES, APPEAL_CATEGORY_LABELS, type AppealCategory } from '@dvor/shared'
import { createAppeal } from '@/entities/appeal'
import { residentErrorText } from '@/shared/lib/resident-error-text'
import { UiButton } from '@/shared/ui/button'
import { ResidentLayout } from '@/widgets/resident-layout'

const router = useRouter()
const category = ref<AppealCategory>('plumbing')
const title = ref('')
const body = ref('')
const place = ref('')
const saving = ref(false)
const errorMessage = ref('')
const categories = APPEAL_CATEGORIES.map((value) => ({
  title: APPEAL_CATEGORY_LABELS[value],
  value,
}))

async function submit() {
  saving.value = true
  errorMessage.value = ''
  try {
    const appeal = await createAppeal({
      category: category.value,
      title: title.value,
      body: body.value,
      place: place.value,
    })
    await router.push(`/appeals/${appeal.id}`)
  } catch (error) {
    errorMessage.value = residentErrorText(error instanceof Error ? error.message : '')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <ResidentLayout>
    <h1>Новое обращение</h1>
    <v-form @submit.prevent="submit">
      <v-select v-model="category" label="Категория" :items="categories" />
      <v-text-field v-model="title" label="Заголовок" />
      <v-textarea v-model="body" label="Что случилось" rows="4" />
      <v-text-field v-model="place" label="Где" />
      <v-alert v-if="errorMessage" class="mb-4" type="error" density="compact">{{ errorMessage }}</v-alert>
      <UiButton type="submit" :loading="saving">Отправить</UiButton>
    </v-form>
  </ResidentLayout>
</template>
