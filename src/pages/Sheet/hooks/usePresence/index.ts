import { useEffect, useMemo, useState } from 'react'
import type { TSheetData } from '@/shared/types'
import type { TPeriodSummary } from '../../types'

/** Simulated Realtime presence: Madina moves around the top of the open month. */
export function usePresence(sheet: TSheetData, summary: TPeriodSummary, isOpen: boolean) {
  const editableLessons = useMemo(() => summary.lessons.filter((l) => summary.graded.has(l.id)), [summary])
  const [presenceAt, setPresenceAt] = useState({ r: 13, c: 6 })
  useEffect(() => {
    if (!isOpen) return
    const t = setInterval(() => setPresenceAt({ r: Math.floor(Math.random() * 18), c: Math.floor(Math.random() * Math.max(1, editableLessons.length)) }), 4000)
    return () => clearInterval(t)
  }, [isOpen, editableLessons.length])
  return isOpen && editableLessons.length && sheet.students[presenceAt.r]
    ? { name: 'Madina', studentId: sheet.students[presenceAt.r].id, lessonId: editableLessons[presenceAt.c % editableLessons.length].id }
    : undefined
}
