import type { TNewCourseForm } from '../../../schemas'

/** CONTEXT presets. The days are ISO weekdays (1 = Monday); they generate lessons once and aren't stored. */
export const WEEKDAY_PRESETS: Record<TNewCourseForm['weekdays'], { label: string; days: number[] }> = {
  mwf: { label: 'Mon, Wed, Fri', days: [1, 3, 5] },
  weekdays: { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  every: { label: 'Every day', days: [1, 2, 3, 4, 5, 6, 7] },
  none: { label: 'No lessons yet', days: [] },
}
