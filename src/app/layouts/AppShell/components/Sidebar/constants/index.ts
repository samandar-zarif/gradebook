import { BookOpen, Building2, CreditCard, History, Shield, SlidersHorizontal, Table2, Users, type LucideIcon } from 'lucide-react'
import type { TNavKey } from '@/shared/auth'
import { courseSheetPath, courseThresholdsPath, PATHS } from '@/shared/constants'

export const NAV: Record<TNavKey, { label: string; icon: LucideIcon; to: (courseId?: string) => string }> = {
  courses: { label: 'Course list', icon: BookOpen, to: () => PATHS.courses },
  sheet: { label: 'Sheet', icon: Table2, to: (id) => (id ? courseSheetPath(id) : PATHS.sheet) },
  thresholds: { label: 'Thresholds', icon: SlidersHorizontal, to: (id) => (id ? courseThresholdsPath(id) : PATHS.thresholds) },
  audit: { label: 'Audit log', icon: History, to: () => PATHS.audit },
  members: { label: 'Members', icon: Users, to: () => PATHS.members },
  permissions: { label: 'Permissions', icon: Shield, to: () => PATHS.permissions },
  billing: { label: 'Billing', icon: CreditCard, to: () => PATHS.billing },
  applications: { label: 'Applications', icon: Building2, to: () => PATHS.applications },
}
