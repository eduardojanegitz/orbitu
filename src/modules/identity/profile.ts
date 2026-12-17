import type { z } from 'zod'
import { getDb } from '@/platform/db'
import type { preferencesSchema, profileSchema } from './rules'

export const updateProfile = (userId: string, profile: z.infer<typeof profileSchema>) =>
  getDb().user.update({ where: { id: userId }, data: profile, select: { id: true } })

export const updatePreferences = (userId: string, changes: z.infer<typeof preferencesSchema>) =>
  getDb().user.update({ where: { id: userId }, data: changes, select: { id: true } })
