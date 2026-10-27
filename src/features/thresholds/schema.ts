import { z } from 'zod'
import { findBandIssues, formatRange } from '@/data/scoring'

const score = z.number({ error: 'Enter a number' }).int('Whole numbers only').min(0, '0–100').max(100, '0–100')

export const bandSchema = z
  .object({
    kind: z.enum(['gift', 'none', 'warning', 'penalty']),
    min: score,
    max: score,
    label: z.string().trim().max(80, 'Keep it under 80 characters'),
  })
  .refine((b) => b.min <= b.max, { path: ['max'], message: 'Max is below min' })

export const bandsFormSchema = z
  .object({ bands: z.array(bandSchema).min(1, 'Add at least one band') })
  .superRefine(({ bands }, ctx) => {
    for (const issue of findBandIssues(bands)) {
      ctx.addIssue({
        code: 'custom',
        path: ['bands'],
        message:
          issue.type === 'gap'
            ? `No band covers ${formatRange(issue.from, issue.to)}.`
            : `Bands overlap at ${formatRange(issue.from, issue.to)}.`,
      })
    }
  })

export type BandsForm = z.infer<typeof bandsFormSchema>
