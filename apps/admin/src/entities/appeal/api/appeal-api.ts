import type { Appeal, AppealDetail, AppealStatus } from '@dvor/shared'
import { apiFetch } from '@/shared/api/http'

export function fetchAppeals(status?: AppealStatus | ''): Promise<{ items: Appeal[] }> {
  const query = status ? `?status=${encodeURIComponent(status)}` : ''
  return apiFetch<{ items: Appeal[] }>(`/appeals${query}`)
}

export function fetchAppeal(id: string): Promise<AppealDetail> {
  return apiFetch<AppealDetail>(`/appeals/${id}`)
}

export function transitionAppeal(id: string, status: AppealStatus, comment: string): Promise<AppealDetail> {
  return apiFetch<AppealDetail>(`/appeals/${id}/transitions`, {
    method: 'POST',
    body: JSON.stringify({ status, comment }),
  })
}
