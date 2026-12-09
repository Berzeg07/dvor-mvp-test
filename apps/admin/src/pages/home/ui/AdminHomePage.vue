<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useSessionStore } from '@/entities/session'
import { useStaffStore } from '@/entities/staff'

const session = useSessionStore()
const staff = useStaffStore()

const roleLabel = computed(() => (session.user?.role === 'admin' ? 'суперадмин' : 'управляющий'))
</script>

<template>
  <section class="admin-home">
    <h1 class="admin-panel__page-title">Кабинет</h1>
    <p v-if="session.user" class="admin-home__lead">
      {{ session.user.displayName }}, вы вошли как {{ roleLabel }}.
    </p>
    <div class="admin-home__links">
      <RouterLink v-if="staff.profile?.canConfigureAccess" to="/access">Конфигуратор доступа</RouterLink>
      <RouterLink
        v-if="staff.profile?.sections.some((grant) => grant.section === 'communities')"
        to="/communities"
      >
        Сообщества
      </RouterLink>
      <RouterLink v-if="staff.profile?.sections.some((grant) => grant.section === 'appeals')" to="/appeals">
        Обращения
      </RouterLink>
    </div>
  </section>
</template>

<style scoped lang="scss">
.admin-home {
  &__lead {
    margin: 0 0 to-rem(16);
    color: var(--admin-muted);
  }

  &__links {
    display: flex;
    gap: to-rem(16);

    a {
      color: var(--admin-primary);
    }
  }
}
</style>
