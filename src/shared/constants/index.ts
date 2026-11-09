import { generatePath } from 'react-router-dom'

// All app URLs. Lives in shared (not app/routes) because pages and shared components link to them.
export const PATHS = {
  home: '/',
  signIn: '/sign-in',
  /** Start a school: sign up, apply, then wait for review */
  start: '/start',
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
  applications: '/admin/applications',
} as const

export const courseSheetPath = (courseId: string) => generatePath(PATHS.courseSheet, { courseId })
export const courseThresholdsPath = (courseId: string) => generatePath(PATHS.courseThresholds, { courseId })
