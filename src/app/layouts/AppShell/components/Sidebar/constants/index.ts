import { BookOpen, Building2, CreditCard, History, Shield, SlidersHorizontal, Table2, Users, type LucideIcon } from 'lucide-react'
import type { TNavKey } from '@/shared/auth'
import { courseSheetPath, courseThresholdsPath, paths } from '@/shared/constants'

export const NAV: Record<TNavKey, { label: string; icon: LucideIcon; to: (courseId: string) => string }> = {
  courses: { label: 'Course list', icon: BookOpen, to: () => paths.courses },
  sheet: { label: 'Sheet', icon: Table2, to: courseSheetPath },
  thresholds: { label: 'Thresholds', icon: SlidersHorizontal, to: courseThresholdsPath },
  audit: { label: 'Audit log', icon: History, to: () => paths.audit },
  members: { label: 'Members', icon: Users, to: () => paths.members },
  permissions: { label: 'Permissions', icon: Shield, to: () => paths.permissions },
  billing: { label: 'Billing', icon: CreditCard, to: () => paths.billing },
  tenants: { label: 'Tenants', icon: Building2, to: () => paths.tenants },
  plans: { label: 'Plans', icon: CreditCard, to: () => paths.plans },
}
