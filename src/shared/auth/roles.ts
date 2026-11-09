import { PATHS } from '@/shared/constants'
import type { TRoleKey } from '@/shared/types'
import { initials } from '@/shared/utils'
import type { TMe } from './me'

// What the signed-in person's role shows in the UI. It only hides UI: what each role may read or
// write is enforced by RLS and has_permission() in the database.

export type TNavKey = 'courses' | 'sheet' | 'thresholds' | 'audit' | 'members' | 'permissions' | 'billing' | 'applications'

export type TRoleInfo = {
  key: TRoleKey
  user: { name: string; initials: string; subtitle: string }
  nav: TNavKey[]
  /** The member's school; undefined for the platform admin */
  tenantId?: string
  tenantName: string
  /** The member's school_members id (the student's own row on their page) */
  memberId?: string
  canCreateCourse: boolean
  home: string
}

const NAV_BY_KEY: Record<TRoleKey, TNavKey[]> = {
  admin: ['applications'],
  head: ['courses', 'sheet', 'thresholds', 'audit', 'members', 'permissions', 'billing'],
  ta: ['courses', 'sheet', 'thresholds', 'audit', 'members'],
  student: [],
}

const KEY_BY_KIND = { head: 'head', staff: 'ta', student: 'student' } as const

/** The admin's or member's role info; undefined for an applicant (no school yet). */
export function roleInfo(me: TMe): TRoleInfo | undefined {
  if (me.isAdmin) {
    return {
      key: 'admin',
      user: { name: 'Platform admin', initials: 'PA', subtitle: me.email },
      nav: NAV_BY_KEY.admin,
      tenantName: 'Gradebook',
      canCreateCourse: false,
      home: PATHS.applications,
    }
  }
  const m = me.member
  if (!m) return undefined
  const key = KEY_BY_KIND[m.roleKind]
  const name = `${m.firstName} ${m.lastName}`
  return {
    key,
    user: { name, initials: initials(name), subtitle: m.roleName },
    nav: NAV_BY_KEY[key],
    tenantId: m.tenantId,
    tenantName: m.tenantName,
    memberId: m.id,
    canCreateCourse: key === 'head',
    home: key === 'student' ? PATHS.me : PATHS.courses,
  }
}
