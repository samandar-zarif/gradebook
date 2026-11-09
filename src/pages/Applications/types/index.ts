import type { Database } from '@/shared/api'

/** One row of list_applications(): the application plus the applicant's name and email */
export type TApplicationRow = Database['public']['Functions']['list_applications']['Returns'][number]
