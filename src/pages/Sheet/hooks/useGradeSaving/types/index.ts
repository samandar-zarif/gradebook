import type { TGradeChange } from '@/shared/types'

/** canRetry is false when the database refused the save (forbidden): retrying can't succeed */
export type TSaveFailure = { changes: TGradeChange[]; title: string; detail: string; canRetry: boolean }
