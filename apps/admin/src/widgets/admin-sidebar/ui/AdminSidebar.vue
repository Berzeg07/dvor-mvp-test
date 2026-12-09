<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useStaffStore } from '@/entities/staff'
import { adminMenuItems } from '@/shared/config/admin-menu'

const route = useRoute()
const staff = useStaffStore()
const items = computed(() => adminMenuItems(staff.profile))

function isActive(to: string) {
  if (to === '/') return route.path === '/'
  return route.path === to || route.path.startsWith(`${to}/`)
}
</script>

<template>
  <v-navigation-drawer class="admin-panel__sidebar" color="#1d2327" width="240" permanent>
    <v-list density="compact" nav class="admin-panel__sidebar-list">
      <v-list-item
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        :prepend-icon="item.icon"
        :title="item.title"
        :active="isActive(item.to)"
        rounded="0"
        class="admin-panel__sidebar-item"
      />
    </v-list>
  </v-navigation-drawer>
</template>
