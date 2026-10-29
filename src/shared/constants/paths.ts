import { generatePath } from 'react-router-dom'

// All app URLs. Lives in shared (not app/routes) because pages and shared components link to them.
export const paths = {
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

export const courseSheetPath = (courseId: string) => generatePath(paths.courseSheet, { courseId })
export const courseThresholdsPath = (courseId: string) => generatePath(paths.courseThresholds, { courseId })
