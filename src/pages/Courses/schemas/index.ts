import { z } from 'zod'

// The database checks the same rules (courses' checks, create_course); these give the form its messages.
export const newCourseSchema = z
  .object({
    name: z.string().trim().min(2, 'At least 2 characters').max(80, 'Keep it under 80 characters'),
    startsOn: z.string().min(1, 'Pick a start date'),
    endsOn: z.string().min(1, 'Pick an end date'),
    weekdays: z.enum(['none', 'every', 'weekdays', 'mwf']),
  })
  .refine((v) => !v.startsOn || !v.endsOn || v.endsOn >= v.startsOn, { path: ['endsOn'], message: 'Ends before it starts' })

export type TNewCourseForm = z.infer<typeof newCourseSchema>
