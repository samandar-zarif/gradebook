import { useEffect } from 'react'
import type { TUseActiveCell } from './types'

/** Tells the sheet which cell the selection's focus is on (for its history and correction). */
export function useActiveCell({ rows, lessons, active, onActive }: TUseActiveCell) {
  const studentId = rows[active.r]?.student.id
  const lessonId = lessons[active.c]?.id
  useEffect(() => {
    onActive?.(studentId && lessonId ? { studentId, lessonId } : undefined)
  }, [studentId, lessonId, onActive])
}
