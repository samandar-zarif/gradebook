import { mockApi } from '@/shared/api'
import { paths } from '@/shared/constants'
import type { RoleKey } from '@/shared/types'

// Demo-only "view as" switch. In the real app the role comes from the signed-in
// profile, and what each role may read or write is enforced by RLS, not by this file.

export type NavKey =
  | 'courses' | 'sheet' | 'thresholds' | 'audit' | 'members' | 'permissions' | 'billing'
  | 'tenants' | 'plans'

export type RoleInfo = {
  key: RoleKey
  label: string
  user: { name: string; initials: string; subtitle: string }
  nav: NavKey[]
  /** undefined = every course in the tenant */
  assignedCourses?: string[]
  canCreateCourse: boolean
  home: string
}

export const ROLES: Record<RoleKey, RoleInfo> = {
  admin: {
    key: 'admin',
    label: 'Platform admin',
    user: { name: 'Platform admin', initials: 'PA', subtitle: 'Gradebook staff' },
    nav: ['tenants', 'plans', 'audit'],
    canCreateCourse: false,
    home: paths.tenants,
  },
  head: {
    key: 'head',
    label: 'Head teacher',
    user: { name: 'Dilnoza Karimova', initials: 'DK', subtitle: 'Head teacher' },
    nav: ['courses', 'sheet', 'thresholds', 'audit', 'members', 'permissions', 'billing'],
    canCreateCourse: true,
    home: paths.courses,
  },
  ta: {
    key: 'ta',
    label: 'TA – Jasur',
    user: { name: 'Jasur Toshmatov', initials: 'JT', subtitle: 'TA · Cohort 7' },
    nav: ['courses', 'sheet', 'thresholds', 'audit', 'members'],
    assignedCourses: mockApi.TA_ASSIGNED_COURSES,
    canCreateCourse: false,
    home: paths.courses,
  },
  student: {
    key: 'student',
    label: 'Student – Aziz',
    user: { name: 'Aziz Rahimov', initials: 'AR', subtitle: 'Student' },
    nav: [],
    assignedCourses: ['c7'],
    canCreateCourse: false,
    home: paths.me,
  },
}

export const ROLE_ORDER: RoleKey[] = ['admin', 'head', 'ta', 'student']

export function canAccessCourse(role: RoleInfo, courseId: string) {
  return !role.assignedCourses || role.assignedCourses.includes(courseId)
}
