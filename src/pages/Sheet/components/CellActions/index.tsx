import { useState } from 'react'
import { History, PencilLine } from 'lucide-react'
import { useCan } from '@/features/permissions'
import { gradeKey } from '@/shared/utils'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { CorrectGradeDialog, HistoryList } from './components'
import { useCanCorrect } from './hooks'
import type { TCellActionsProps } from './types'

/** The active cell: its history (view_audit_log) and, in a closed month, a correction (correct_closed_grades). */
export function CellActions({ sheet, cell }: TCellActionsProps) {
  const canHistory = useCan('view_audit_log', sheet.course.id)
  const canCorrect = useCanCorrect({ sheet, cell })
  const [correcting, setCorrecting] = useState(false)
  const lesson = sheet.lessons.find((l) => l.id === cell.lessonId)
  const student = sheet.students.find((s) => s.id === cell.studentId)
  const period = sheet.periods.find((p) => p.id === lesson?.periodId)
  if (!lesson || !student || (!canHistory && !canCorrect)) return null

  const title = `L${lesson.number} · ${student.name} · ${period?.label}`
  const current = sheet.grades.get(gradeKey(student.id, lesson.id)) ?? null
  return (
    <span className="flex items-center gap-2">
      <span className="text-zinc-300">·</span>
      <span className="text-zinc-700">
        L{lesson.number} · {student.name}
      </span>
      {canHistory && (
        <Popover>
          <PopoverTrigger className="flex items-center gap-1 rounded px-1 text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900">
            <History className="size-3" /> History
          </PopoverTrigger>
          <PopoverContent side="top" align="start" className="w-80 p-0 text-[13px]">
            <div className="border-b px-3 py-2 font-medium">{title}</div>
            <HistoryList lessonId={lesson.id} studentId={student.id} />
          </PopoverContent>
        </Popover>
      )}
      {canCorrect && period?.status === 'closed' && (
        <>
          <button onClick={() => setCorrecting(true)} className="flex items-center gap-1 rounded px-1 text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900">
            <PencilLine className="size-3" /> Correct…
          </button>
          {correcting && (
            <CorrectGradeDialog
              open
              onOpenChange={setCorrecting}
              courseId={sheet.course.id}
              lessonId={lesson.id}
              studentId={student.id}
              title={title}
              current={current}
            />
          )}
        </>
      )}
    </span>
  )
}
