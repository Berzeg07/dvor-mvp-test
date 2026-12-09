<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { AuthUser } from '@dvor/shared'

defineProps<{
  user: AuthUser | null
}>()

const emit = defineEmits<{
  logout: []
}>()
</script>

<template>
  <v-app-bar class="admin-panel__top-bar" color="#1d2327" height="44" flat>
    <v-app-bar-title class="ml-2">
      <RouterLink to="/" class="admin-panel__top-bar-logo">Двор</RouterLink>
    </v-app-bar-title>
    <v-spacer />
    <span v-if="user" class="admin-panel__top-bar-user">{{ user.displayName }}</span>
    <v-btn variant="text" class="admin-panel__top-bar-logout" @click="emit('logout')">Выйти</v-btn>
  </v-app-bar>
</template>
