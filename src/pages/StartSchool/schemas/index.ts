import { z } from 'zod'

// CONTEXT (school application): these fields and nothing more. The table's checks repeat the limits.
export const applicationSchema = z.object({
  schoolName: z.string().trim().min(2, 'At least 2 characters').max(80, 'Keep it under 80 characters'),
  // "https://" is added when missing, then it must be a real http(s) URL
  website: z
    .string()
    .trim()
    .min(1, 'Add your website or a social page')
    .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
    .pipe(z.url({ protocol: /^https?$/, message: 'Enter a valid link, like yourschool.com' }).max(255, 'That link is too long')),
  size: z.enum(['1-50', '51-200', '201-1000', '1000+'], { message: 'Pick one' }),
  courses: z.string().trim().min(20, 'Tell us a bit more (at least 20 characters)').max(500, 'Keep it under 500 characters'),
  notes: z.string().trim().max(1000, 'Keep it under 1,000 characters'),
})

export type TApplicationForm = z.input<typeof applicationSchema>
export type TApplicationValues = z.output<typeof applicationSchema>

export const signUpSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name').max(50, 'Too long'),
  lastName: z.string().trim().min(1, 'Enter your last name').max(50, 'Too long'),
  email: z.email('Enter your email address').trim().toLowerCase(),
})

export type TSignUpForm = z.infer<typeof signUpSchema>
