import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { TA_ASSIGNED_COURSES } from '@/data/seed'
import type { RoleKey } from '@/data/types'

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
    home: '/admin/tenants',
  },
  head: {
    key: 'head',
    label: 'Head teacher',
    user: { name: 'Dilnoza Karimova', initials: 'DK', subtitle: 'Head teacher' },
    nav: ['courses', 'sheet', 'thresholds', 'audit', 'members', 'permissions', 'billing'],
    canCreateCourse: true,
    home: '/courses',
  },
  ta: {
    key: 'ta',
    label: 'TA – Jasur',
    user: { name: 'Jasur Toshmatov', initials: 'JT', subtitle: 'TA · Cohort 7' },
    nav: ['courses', 'sheet', 'thresholds', 'audit', 'members'],
    assignedCourses: TA_ASSIGNED_COURSES,
    canCreateCourse: false,
    home: '/courses',
  },
  student: {
    key: 'student',
    label: 'Student – Aziz',
    user: { name: 'Aziz Rahimov', initials: 'AR', subtitle: 'Student' },
    nav: [],
    assignedCourses: ['c7'],
    canCreateCourse: false,
    home: '/me',
  },
}

export const ROLE_ORDER: RoleKey[] = ['admin', 'head', 'ta', 'student']

type Ctx = { role: RoleInfo; setRole: (r: RoleKey) => void }
const RoleContext = createContext<Ctx | null>(null)

export function RoleProvider({ children }: { children: ReactNode }) {
  const [key, setKey] = useState<RoleKey>('head')
  const value = useMemo(() => ({ role: ROLES[key], setRole: setKey }), [key])
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>
}

export function useRole() {
  const ctx = useContext(RoleContext)
  if (!ctx) throw new Error('useRole must be used inside RoleProvider')
  return ctx
}

export function canAccessCourse(role: RoleInfo, courseId: string) {
  return !role.assignedCourses || role.assignedCourses.includes(courseId)
}
