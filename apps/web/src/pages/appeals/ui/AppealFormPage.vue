<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { APPEAL_CATEGORIES, APPEAL_CATEGORY_LABELS, type AppealCategory } from '@dvor/shared'
import { createAppeal } from '@/entities/appeal'
import { appealFieldErrors, type AppealField } from '@/pages/appeals/lib/appeal-field-errors'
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
const fieldErrors = ref<Partial<Record<AppealField, string>>>({})
const categories = APPEAL_CATEGORIES.map((value) => ({
  title: APPEAL_CATEGORY_LABELS[value],
  value,
}))

function clearField(field: AppealField) {
  if (!fieldErrors.value[field]) return
  const next = { ...fieldErrors.value }
  delete next[field]
  fieldErrors.value = next
}

async function submit() {
  errorMessage.value = ''
  const errors = appealFieldErrors({
    category: category.value,
    title: title.value,
    body: body.value,
    place: place.value,
  })
  fieldErrors.value = errors
  const messages = Object.values(errors)
  if (messages.length > 0) {
    errorMessage.value = messages.join(' ')
    return
  }
  saving.value = true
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
    <v-form class="appeal-form" @submit.prevent="submit">
      <v-select v-model="category" label="Категория" :items="categories" />
      <v-text-field
        v-model="title"
        label="Заголовок"
        :error-messages="fieldErrors.title"
        @update:model-value="clearField('title')"
      />
      <v-textarea
        v-model="body"
        label="Что случилось"
        rows="4"
        :error-messages="fieldErrors.body"
        @update:model-value="clearField('body')"
      />
      <v-text-field
        v-model="place"
        label="Номер дома и квартиры"
        :error-messages="fieldErrors.place"
        @update:model-value="clearField('place')"
      />
      <v-alert v-if="errorMessage" class="mb-4" type="error" density="compact">{{ errorMessage }}</v-alert>
      <UiButton type="submit" :loading="saving">Отправить</UiButton>
    </v-form>
  </ResidentLayout>
</template>

<style scoped lang="scss">
.appeal-form :deep(.v-input--error) {
  margin-bottom: to-rem(8);

  .v-field {
    outline: 2px solid #ef6b73;
    border-radius: 4px;
  }

  .v-input__details {
    align-items: flex-start;
    min-height: to-rem(44);
    padding-top: to-rem(16);
    padding-bottom: to-rem(10);
  }
}
</style>
