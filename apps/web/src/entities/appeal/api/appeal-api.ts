import type { Appeal, AppealDetail, CreateAppeal } from '@dvor/shared'
import { apiFetch } from '@/shared/api/http'

export function fetchAppeals(status?: string): Promise<{ items: Appeal[] }> {
  const query = status ? `?status=${encodeURIComponent(status)}` : ''
  return apiFetch<{ items: Appeal[] }>(`/appeals${query}`)
}

export function createAppeal(body: CreateAppeal): Promise<Appeal> {
  return apiFetch<Appeal>('/appeals', { method: 'POST', body: JSON.stringify(body) })
}

export function fetchAppeal(id: string): Promise<AppealDetail> {
  return apiFetch<AppealDetail>(`/appeals/${id}`)
}

export function transitionAppeal(id: string, status: string, comment?: string): Promise<AppealDetail> {
  return apiFetch<AppealDetail>(`/appeals/${id}/transitions`, {
    method: 'POST',
    body: JSON.stringify({ status, comment }),
  })
}
