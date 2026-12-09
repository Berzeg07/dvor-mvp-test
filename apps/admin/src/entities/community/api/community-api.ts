import type { Community, CommunityDetail, CreateCommunity, UpdateCommunity } from '@dvor/shared'
import { apiFetch } from '@/shared/api/http'

export function fetchCommunities(): Promise<{ items: Community[] }> {
  return apiFetch('/communities')
}

export function fetchCommunity(id: string): Promise<CommunityDetail> {
  return apiFetch(`/communities/${id}`)
}

export function updateCommunity(id: string, body: UpdateCommunity): Promise<CommunityDetail> {
  return apiFetch(`/communities/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
}

export function createCommunity(body: CreateCommunity): Promise<Community> {
  return apiFetch('/communities', { method: 'POST', body: JSON.stringify(body) })
}

export function rotateInvite(id: string): Promise<Community> {
  return apiFetch(`/communities/${id}/invites`, { method: 'POST' })
}
