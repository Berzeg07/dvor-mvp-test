import { z } from 'zod'

export const STAFF_SECTIONS = ['communities', 'appeals'] as const
export const SECTION_ACCESS_LEVELS = ['full', 'limited'] as const

export const StaffSectionSchema = z.enum(STAFF_SECTIONS)
export const SectionAccessSchema = z.enum(SECTION_ACCESS_LEVELS)
export type StaffSection = z.infer<typeof StaffSectionSchema>

export const SECTION_LABELS: Record<StaffSection, string> = {
  communities: 'Сообщества',
  appeals: 'Обращения',
}

export function sectionLabel(section: StaffSection, access: 'full' | 'limited'): string {
  const level = access === 'full' ? 'полный' : 'огранич.'
  return `${SECTION_LABELS[section]} (${level})`
}

export const StaffGrantSchema = z.object({
  section: StaffSectionSchema,
  access: SectionAccessSchema,
})
export type StaffGrant = z.infer<typeof StaffGrantSchema>

export const StaffCommunityRefSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
})

export const StaffUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  displayName: z.string(),
  role: z.enum(['admin', 'moderator']),
  isActive: z.boolean(),
  sections: z.array(StaffGrantSchema),
  communities: z.array(StaffCommunityRefSchema),
})
export type StaffUser = z.infer<typeof StaffUserSchema>

export const StaffUserListSchema = z.object({
  items: z.array(StaffUserSchema),
})

export const StaffMeSchema = z.object({
  canConfigureAccess: z.boolean(),
  sections: z.array(StaffGrantSchema),
})
export type StaffMe = z.infer<typeof StaffMeSchema>

export const CreateManagerSchema = z.object({
  email: z.string().email(),
  displayName: z.string().trim().min(2).max(80),
  sections: z.array(StaffGrantSchema).max(STAFF_SECTIONS.length),
})
export type CreateManager = z.infer<typeof CreateManagerSchema>

export const UpdateManagerSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  isActive: z.boolean(),
  sections: z.array(StaffGrantSchema).max(STAFF_SECTIONS.length),
  transferToUserId: z.string().uuid().optional(),
})
export type UpdateManager = z.infer<typeof UpdateManagerSchema>

export const DeleteManagerSchema = z.object({
  transferToUserId: z.string().uuid().optional(),
})

export const CreatedManagerSchema = z.object({
  manager: StaffUserSchema,
  password: z.string().min(8),
})

export const ResetPasswordSchema = z.object({
  password: z.string().min(8),
})
