<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useSessionStore } from '@/entities/session'
import { registerFieldErrors, registerServerField, type RegisterField } from '@/pages/register/lib/register-field-errors'
import { residentErrorText } from '@/shared/lib/resident-error-text'
import { UiButton } from '@/shared/ui/button'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()
const email = ref('')
const password = ref('')
const displayName = ref('')
const inviteCode = ref(typeof route.query.code === 'string' ? route.query.code : '')
const loading = ref(false)
const errorMessage = ref('')
const fieldErrors = ref<Partial<Record<RegisterField, string>>>({})

function clearField(field: RegisterField) {
  if (!fieldErrors.value[field]) return
  const next = { ...fieldErrors.value }
  delete next[field]
  fieldErrors.value = next
}

async function submit() {
  errorMessage.value = ''
  const errors = registerFieldErrors({
    displayName: displayName.value,
    email: email.value,
    password: password.value,
    inviteCode: inviteCode.value,
  })
  fieldErrors.value = errors
  if (Object.keys(errors).length > 0) {
    errorMessage.value = residentErrorText('VALIDATION_ERROR')
    return
  }
  loading.value = true
  try {
    await session.register({
      email: email.value,
      password: password.value,
      displayName: displayName.value,
      inviteCode: inviteCode.value,
    })
    await router.push('/')
  } catch (error) {
    const code = error instanceof Error ? error.message : ''
    const field = registerServerField(code)
    fieldErrors.value = field ? { [field]: residentErrorText(code) } : {}
    errorMessage.value = residentErrorText(code)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="register-page">
    <v-card class="register-card">
      <v-card-title>Регистрация жителя</v-card-title>
      <v-card-text>
        <v-form @submit.prevent="submit">
          <v-text-field
            v-model="displayName"
            label="Имя"
            autocomplete="name"
            variant="outlined"
            :error-messages="fieldErrors.displayName"
            @update:model-value="clearField('displayName')"
          />
          <v-text-field
            v-model="email"
            label="Email"
            type="email"
            autocomplete="email"
            variant="outlined"
            :error-messages="fieldErrors.email"
            @update:model-value="clearField('email')"
          />
          <v-text-field
            v-model="password"
            label="Пароль"
            type="password"
            autocomplete="new-password"
            variant="outlined"
            :error-messages="fieldErrors.password"
            @update:model-value="clearField('password')"
          />
          <v-text-field
            v-model="inviteCode"
            label="Код приглашения"
            variant="outlined"
            :error-messages="fieldErrors.inviteCode"
            @update:model-value="clearField('inviteCode')"
          />
          <v-alert v-if="errorMessage" class="mb-4" type="error" density="compact">{{ errorMessage }}</v-alert>
          <UiButton type="submit" :loading="loading" block>Создать аккаунт</UiButton>
        </v-form>
        <p class="register-card__login">
          Уже есть аккаунт?
          <RouterLink to="/login">Войти</RouterLink>
        </p>
      </v-card-text>
    </v-card>
  </main>
</template>

<style scoped lang="scss">
.register-page {
  display: grid;
  min-height: 100vh;
  padding: to-rem(24);
  place-items: center;
}

.register-card {
  width: min(100%, to-rem(420));
  border: 1px solid $color-border;

  &__login {
    margin: to-rem(16) 0 0;

    a {
      color: $color-accent;
    }
  }

  :deep(.v-input--error) {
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
}
</style>
