<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { useSessionStore } from '@/entities/session'
import { useStaffStore } from '@/entities/staff'
import { adminAccessRedirect } from '@/shared/config/admin-menu'
import { sectionBackTarget } from '@/shared/config/section-back'
import { UiSkeleton } from '@/shared/ui/skeleton'
import { AdminSidebar } from '@/widgets/admin-sidebar'
import { AdminTopBar } from '@/widgets/admin-top-bar'

const session = useSessionStore()
const staff = useStaffStore()
const router = useRouter()
const route = useRoute()
const ready = ref(false)
const backTo = computed(() => sectionBackTarget(route.path))

async function logout() {
  staff.clear()
  await session.logout()
  await router.push('/login')
}

async function guardRoute() {
  const profile = staff.profile
  if (!profile) return
  const next = adminAccessRedirect(route.path, profile)
  if (next) await router.replace(next)
}

onMounted(async () => {
  try {
    await staff.load()
    await guardRoute()
  } catch {
    await logout()
    return
  } finally {
    ready.value = true
  }
})

watch(() => route.path, () => {
  void guardRoute()
})
</script>

<template>
  <div class="admin-panel">
    <AdminTopBar :user="session.user" @logout="logout" />
    <AdminSidebar />
    <v-main class="admin-panel__main">
      <div class="admin-panel__content" :class="{ 'admin-panel__content--with-back': backTo }">
        <v-btn v-if="backTo" class="admin-panel__back" variant="outlined" color="primary" :to="backTo">
          Назад
        </v-btn>
        <UiSkeleton v-if="!ready" height="2.5rem" width="16rem" />
        <RouterView v-else />
      </div>
    </v-main>
  </div>
</template>
