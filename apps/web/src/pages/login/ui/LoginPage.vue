<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useSessionStore } from '@/entities/session'
import { loginFieldErrors, type LoginField } from '@/pages/login/lib/login-field-errors'
import { residentErrorText } from '@/shared/lib/resident-error-text'
import { UiButton } from '@/shared/ui/button'

const router = useRouter()
const session = useSessionStore()
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')
const fieldErrors = ref<Partial<Record<LoginField, string>>>({})

function clearField(field: LoginField) {
  if (!fieldErrors.value[field]) return
  const next = { ...fieldErrors.value }
  delete next[field]
  fieldErrors.value = next
}

async function submit(): Promise<void> {
  error.value = ''
  const errors = loginFieldErrors({ email: email.value, password: password.value })
  fieldErrors.value = errors
  if (Object.keys(errors).length > 0) {
    error.value = residentErrorText('VALIDATION_ERROR')
    return
  }
  loading.value = true
  try {
    await session.login({ email: email.value, password: password.value })
    await router.push('/')
  } catch (cause) {
    error.value = residentErrorText(cause instanceof Error ? cause.message : '')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <v-card class="login-card" elevation="8">
      <v-card-title class="text-h5">{{ title }}</v-card-title>
      <v-card-text>
        <v-form @submit.prevent="submit">
          <v-text-field
            v-model="email"
            label="Email"
            type="email"
            autocomplete="email"
            :error-messages="fieldErrors.email"
            @update:model-value="clearField('email')"
          />
          <v-text-field
            v-model="password"
            label="Пароль"
            type="password"
            autocomplete="current-password"
            :error-messages="fieldErrors.password"
            @update:model-value="clearField('password')"
          />
          <v-alert v-if="error" class="mb-4" type="error" density="compact">
            {{ error }}
          </v-alert>
          <UiButton type="submit" :loading="loading" block>Войти</UiButton>
        </v-form>
        <p class="login-card__register">
          Есть код приглашения?
          <RouterLink to="/register">Регистрация</RouterLink>
        </p>
      </v-card-text>
    </v-card>
  </main>
</template>

<script lang="ts">
export default {
  data: () => ({
    title: 'Кабинет',
  }),
}
</script>

<style scoped lang="scss">
.login-page {
  display: grid;
  min-height: 100vh;
  padding: $space-lg;
  place-items: center;
}

.login-card {
  width: min(100%, to-rem(420));
  border: 1px solid $color-border;

  &__register {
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
