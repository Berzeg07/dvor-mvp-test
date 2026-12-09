import { z } from 'zod'

export const APPEAL_STATUSES = ['new', 'in_progress', 'resolved', 'rejected', 'cancelled'] as const
export const APPEAL_CATEGORIES = ['plumbing', 'electricity', 'elevator', 'yard', 'common', 'other'] as const

export const AppealStatusSchema = z.enum(APPEAL_STATUSES)
export const AppealCategorySchema = z.enum(APPEAL_CATEGORIES)
export type AppealStatus = z.infer<typeof AppealStatusSchema>
export type AppealCategory = z.infer<typeof AppealCategorySchema>

export const APPEAL_STATUS_LABELS: Record<AppealStatus, string> = {
  new: 'Новое',
  in_progress: 'В работе',
  resolved: 'Решено',
  rejected: 'Отклонено',
  cancelled: 'Отменено',
}

export const APPEAL_CATEGORY_LABELS: Record<AppealCategory, string> = {
  plumbing: 'Сантехника',
  electricity: 'Электрика',
  elevator: 'Лифт',
  yard: 'Двор и территория',
  common: 'Общедомовое',
  other: 'Другое',
}

const NEXT_STATUS: Record<AppealStatus, AppealStatus[]> = {
  new: ['in_progress', 'rejected', 'cancelled'],
  in_progress: ['resolved', 'rejected'],
  resolved: [],
  rejected: [],
  cancelled: [],
}

export function appealTransitionError(
  current: AppealStatus,
  next: AppealStatus,
  actorIsAuthor: boolean,
  actorIsManager: boolean,
  comment: string,
): 'FORBIDDEN' | 'INVALID_TRANSITION' | 'COMMENT_REQUIRED' | null {
  const managerStatus = next === 'in_progress' || next === 'resolved' || next === 'rejected'
  const roleAllows = next === 'cancelled' ? actorIsAuthor : actorIsManager && managerStatus
  if (!roleAllows) return 'FORBIDDEN'
  if (!NEXT_STATUS[current].includes(next)) return 'INVALID_TRANSITION'
  if (next !== 'cancelled' && comment.trim().length < 3) return 'COMMENT_REQUIRED'
  return null
}

const PersonSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string(),
})

export const AppealSchema = z.object({
  id: z.string().uuid(),
  category: AppealCategorySchema,
  title: z.string(),
  body: z.string(),
  place: z.string(),
  status: AppealStatusSchema,
  author: PersonSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})
export type Appeal = z.infer<typeof AppealSchema>

export const AppealEventSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['created', 'status_changed']),
  fromStatus: AppealStatusSchema.nullable(),
  toStatus: AppealStatusSchema,
  comment: z.string().nullable(),
  actor: PersonSchema,
  createdAt: z.string().datetime(),
})
export type AppealEvent = z.infer<typeof AppealEventSchema>

export const AppealListSchema = z.object({
  items: z.array(AppealSchema),
})

export const AppealDetailSchema = z.object({
  appeal: AppealSchema,
  events: z.array(AppealEventSchema),
})
export type AppealDetail = z.infer<typeof AppealDetailSchema>

export const CreateAppealSchema = z.object({
  category: AppealCategorySchema,
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(10).max(2000),
  place: z.string().trim().min(2).max(120),
})
export type CreateAppeal = z.infer<typeof CreateAppealSchema>

export const AppealListQuerySchema = z.object({
  status: AppealStatusSchema.optional(),
})

export const AppealTransitionSchema = z.object({
  status: AppealStatusSchema,
  comment: z.string().trim().max(1000).optional(),
})
export type AppealTransition = z.infer<typeof AppealTransitionSchema>
