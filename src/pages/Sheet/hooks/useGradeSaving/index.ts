import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutationState } from '@tanstack/react-query'
import { saveGradesKey, useSaveGrades } from '@/features/grading'
import { AppError, errorMessage } from '@/shared/api'
import type { TGradeChange, TPeriod, TSheetData } from '@/shared/types'
import { gradeKey } from '@/shared/utils'
import type { TSaveFailure } from './types'

/** Saving / failed cells, the rollback card, and a 50-step undo stack for one open period. */
export function useGradeSaving(sheet: TSheetData, period: TPeriod, canEdit: boolean) {
  const courseId = sheet.course.id
  const save = useSaveGrades(courseId)
  const pendingBatches = useMutationState({
    filters: { mutationKey: saveGradesKey(courseId), status: 'pending' },
    select: (m) => m.state.variables as TGradeChange[],
  })
  const saving = useMemo(() => new Set(pendingBatches.flat().map((c) => gradeKey(c.studentId, c.lessonId))), [pendingBatches])
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const [failure, setFailure] = useState<TSaveFailure | null>(null)
  const undoStack = useRef<TGradeChange[][]>([])

  const describe = (changes: TGradeChange[], message: string) => {
    if (changes.length === 1) {
      const c = changes[0]
      const s = sheet.students.find((x) => x.id === c.studentId)
      const l = sheet.lessons.find((x) => x.id === c.lessonId)
      const prev = sheet.grades.get(gradeKey(c.studentId, c.lessonId))
      return `${s?.name} · L${l?.number} rolled back to ${prev ?? 'empty'}. ${message}`
    }
    return `${changes.length} cells rolled back. ${message}`
  }

  const send = (changes: TGradeChange[]) => {
    const keys = changes.map((c) => gradeKey(c.studentId, c.lessonId))
    setFailed((f) => {
      if (!keys.some((k) => f.has(k))) return f
      const next = new Set(f)
      keys.forEach((k) => next.delete(k))
      return next
    })
    save.mutate(changes, {
      onError: (err) => {
        // Forbidden: the viewer may not edit these cells (the screen was out of date, or never matched).
        // The app re-reads the permissions (useRecheckOnForbidden), so the cells lock by themselves; a
        // Retry would only be refused again. The edit is undone, not pending, so it isn't marked "not saved".
        const forbidden = err instanceof AppError && err.code === 'forbidden'
        if (!forbidden) setFailed((f) => new Set([...f, ...keys]))
        setFailure(
          forbidden
            ? { changes, title: 'Not allowed', detail: describe(changes, "You don't have permission to edit these grades."), canRetry: false }
            : { changes, title: 'Save failed', detail: describe(changes, errorMessage(err)), canRetry: true },
        )
      },
    })
  }

  const commit = (changes: TGradeChange[]) => {
    undoStack.current.push(
      changes.map((c) => ({ ...c, value: sheet.grades.get(gradeKey(c.studentId, c.lessonId)) ?? null })),
    )
    if (undoStack.current.length > 50) undoStack.current.shift()
    send(changes)
  }
  const undo = () => {
    if (!canEdit) return
    const batch = undoStack.current.pop()
    if (batch) send(batch)
  }
  // Undo history belongs to one open period; drop it when the period changes or closes.
  useEffect(() => {
    undoStack.current = []
  }, [period.id, period.status])

  const retry = (f: TSaveFailure) => {
    send(f.changes)
    setFailure(null)
  }

  return { saving, failed, failure, dismissFailure: () => setFailure(null), retry, commit, undo }
}

export type { TSaveFailure } from './types'
