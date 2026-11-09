import { useState, type FormEvent } from 'react'
import { useCorrectGrade } from '@/features/grading'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import type { TCorrectGradeDialogProps } from './types'

/**
 * CONTEXT (corrections after close): a month is never reopened. A closed month's grade changes only
 * with a reason, enforced in the database; the change and its reason go to the history, and the
 * student's stored outcome is recalculated.
 */
export function CorrectGradeDialog({ courseId, lessonId, studentId, title, current, open, onOpenChange }: TCorrectGradeDialogProps) {
  const correct = useCorrectGrade(courseId)
  const [score, setScore] = useState(current == null ? '' : String(current))
  const [reason, setReason] = useState('')
  const value = score.trim() === '' ? null : Number(score)
  const validScore = value == null || (Number.isInteger(value) && value >= 0 && value <= 100)
  const changed = value !== current

  const submit = (e: FormEvent) => {
    e.preventDefault()
    correct.mutate({ lessonId, studentId, score: value, reason: reason.trim() }, { onSuccess: () => onOpenChange(false) })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="text-[13px] sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Correct a closed grade</DialogTitle>
          <DialogDescription>{title}. The reason is saved in the cell's history, and the month's outcome is recalculated.</DialogDescription>
        </DialogHeader>
        <form id="correct-grade" onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="score">
              Score <span className="font-normal text-zinc-400">(now {current ?? 'not graded'}; empty clears it)</span>
            </Label>
            <Input id="score" autoFocus inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value)} aria-invalid={!validScore} className="w-24" />
            {!validScore && <span className="text-xs text-red-600">A whole number from 0 to 100</span>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Textarea id="reason" rows={3} maxLength={500} placeholder="Re-marked the test: question 4 used the wrong key" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="correct-grade" disabled={!validScore || !changed || !reason.trim() || correct.isPending}>
            {correct.isPending ? 'Saving…' : 'Save correction'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
