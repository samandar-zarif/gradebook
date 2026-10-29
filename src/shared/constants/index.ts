import { generatePath } from 'react-router-dom'

// All app URLs. Lives in shared (not app/routes) because pages and shared components link to them.
export const PATHS = {
  home: '/',
  me: '/me',
  courses: '/courses',
  courseSheet: '/courses/:courseId/sheet',
  courseThresholds: '/courses/:courseId/thresholds',
  sheet: '/sheet',
  thresholds: '/thresholds',
  audit: '/audit',
  members: '/members',
  permissions: '/permissions',
  billing: '/billing',
  tenants: '/admin/tenants',
  plans: '/admin/plans',
} as const

export const courseSheetPath = (courseId: string) => generatePath(PATHS.courseSheet, { courseId })
export const courseThresholdsPath = (courseId: string) => generatePath(PATHS.courseThresholds, { courseId })
