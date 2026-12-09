import type { User } from '@prisma/client'
import type { AuthUser } from '@dvor/shared'

export function toAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    isActive: user.isActive,
  }
}
