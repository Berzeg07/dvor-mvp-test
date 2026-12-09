import type { StaffMe } from '@dvor/shared'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchStaffMe } from '@/entities/staff/api/staff-api'

export const useStaffStore = defineStore('staff', () => {
  const profile = ref<StaffMe | null>(null)

  async function load(): Promise<void> {
    profile.value = await fetchStaffMe()
  }

  function clear(): void {
    profile.value = null
  }

  return { profile, load, clear }
})
