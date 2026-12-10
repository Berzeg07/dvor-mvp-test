<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSessionStore } from '@/entities/session'
import { residentBackTarget } from '@/shared/config/section-back'

const session = useSessionStore()
const router = useRouter()
const route = useRoute()
const backTo = computed(() => residentBackTarget(route.path))

async function logout() {
  await session.logout()
  await router.push('/login')
}
</script>

<template>
  <div class="resident">
    <header class="resident__bar">
      <router-link class="resident__logo" to="/">Двор</router-link>
      <span v-if="session.user">{{ session.user.displayName }}</span>
      <button class="resident__logout" type="button" @click="logout">Выйти</button>
    </header>
    <main class="resident__main">
      <div v-if="backTo" class="resident__back-row">
        <v-btn variant="outlined" color="primary" :to="backTo">Назад</v-btn>
      </div>
      <slot />
    </main>
  </div>
</template>

<style scoped lang="scss">
.resident {
  min-height: 100vh;

  &__bar {
    display: flex;
    align-items: center;
    gap: to-rem(12);
    padding: to-rem(12) to-rem(16);
    background: #1a1d24;
  }

  &__logo {
    margin-right: auto;
    color: inherit;
    font-size: to-rem(18);
    text-decoration: none;
  }

  &__logout {
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  &__main {
    width: min(100%, to-rem(760));
    margin: 0 auto;
    padding: to-rem(16);
  }

  &__back-row {
    display: flex;
    justify-content: flex-end;
    margin-bottom: to-rem(8);
  }
}
</style>
