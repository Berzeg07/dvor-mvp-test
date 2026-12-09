import type { CreateManager, StaffMe, StaffUser, UpdateManager } from '@dvor/shared'
import { apiFetch } from '@/shared/api/http'

export function fetchStaffMe(): Promise<StaffMe> {
  return apiFetch<StaffMe>('/staff/me')
}

export function fetchManagers(): Promise<{ items: StaffUser[] }> {
  return apiFetch<{ items: StaffUser[] }>('/staff/managers')
}

export function createManager(body: CreateManager): Promise<{ manager: StaffUser; password: string }> {
  return apiFetch('/staff/managers', { method: 'POST', body: JSON.stringify(body) })
}

export function updateManager(id: string, body: UpdateManager): Promise<StaffUser> {
  return apiFetch(`/staff/managers/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
}

export function resetManagerPassword(id: string): Promise<{ password: string }> {
  return apiFetch(`/staff/managers/${id}/reset-password`, { method: 'POST' })
}

export function deleteManager(id: string, transferToUserId?: string): Promise<void> {
  return apiFetch(`/staff/managers/${id}`, {
    method: 'DELETE',
    body: JSON.stringify(transferToUserId ? { transferToUserId } : {}),
  })
}
