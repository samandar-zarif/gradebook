import type { TApplication } from '@/shared/auth'
import type { TApplicationForm } from '../../../schemas'

/** The form's starting values: empty, or the rejected application being edited. */
export const toFormValues = (a?: TApplication): TApplicationForm => ({
  schoolName: a?.school_name ?? '',
  website: a?.website ?? '',
  size: a?.size as TApplicationForm['size'],
  courses: a?.courses ?? '',
  notes: a?.notes ?? '',
})
