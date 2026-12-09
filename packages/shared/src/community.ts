import { z } from 'zod'

export const COMMUNITY_INVITE_TTL_MS = 14 * 24 * 60 * 60 * 1000

export const InviteSchema = z.object({
  code: z.string().min(8).max(8),
  expiresAt: z.string().datetime(),
  url: z.string().url(),
})

export const CommunitySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  address: z.string(),
  invite: InviteSchema.nullable(),
  manager: z.object({
    id: z.string().uuid(),
    displayName: z.string(),
  }),
})
export type Community = z.infer<typeof CommunitySchema>

export const CommunityListSchema = z.object({
  items: z.array(CommunitySchema),
})

export const CreateCommunitySchema = z.object({
  name: z.string().trim().min(2).max(80),
  address: z.string().trim().min(5).max(160),
})
export type CreateCommunity = z.infer<typeof CreateCommunitySchema>

export const CommunityResidentSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string(),
})
export type CommunityResident = z.infer<typeof CommunityResidentSchema>

export const CommunityDetailSchema = CommunitySchema.extend({
  residents: z.array(CommunityResidentSchema),
})
export type CommunityDetail = z.infer<typeof CommunityDetailSchema>

export const UpdateCommunitySchema = z.object({
  name: z.string().trim().min(2).max(80),
  address: z.string().trim().min(5).max(160),
  managerId: z.string().uuid().optional(),
})
export type UpdateCommunity = z.infer<typeof UpdateCommunitySchema>

export const RotateInviteResponseSchema = CommunitySchema
