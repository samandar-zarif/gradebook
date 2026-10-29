import { Lock, TriangleAlert } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import { Button } from '@/shared/ui/button'
import type { TCourse, TPeriod } from '@/shared/types'
import { cn } from '@/shared/lib/cn'
import type { TOutcomeCounts } from '../../types'

type TProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  course: TCourse
  period: TPeriod
  counts: TOutcomeCounts
  missingStudents: number
  pending: boolean
  onConfirm: () => void
  onOpenSheet?: () => void
}

const TILES = [
  { key: 'gift', label: 'Gift', box: 'bg-[#ecfdf3] border-[#bbf7d0]', label_: 'text-[#15803d]', value: 'text-[#14532d]' },
  { key: 'none', label: 'No outcome', box: 'bg-surface border-zinc-200', label_: 'text-zinc-500', value: '' },
  { key: 'warning', label: 'Warning', box: 'bg-[#fffbeb] border-[#fde68a]', label_: 'text-[#b45309]', value: 'text-[#78350f]' },
  { key: 'penalty', label: 'Penalty', box: 'bg-[#fef2f2] border-[#fecaca]', label_: 'text-[#b91c1c]', value: 'text-[#7f1d1d]' },
] as const

export function CloseMonthDialog({ open, onOpenChange, course, period, counts, missingStudents, pending, onConfirm, onOpenSheet }: TProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="w-[520px] max-w-[calc(100vw-32px)] gap-0 overflow-hidden rounded-xl p-0 text-[13px] data-[size=default]:sm:max-w-[520px]">
        <div className="flex items-start border-b border-line-soft px-5 pt-[18px] pb-3.5">
          <div className="flex-1">
            <AlertDialogTitle className="text-base font-semibold">Close {period.label}?</AlertDialogTitle>
            <div className="mt-0.5 text-zinc-500">
              {course.name} · {course.studentCount} students
            </div>
          </div>
          <span className="kbd border-zinc-200 text-zinc-400">Esc</span>
        </div>
        <div className="flex flex-col gap-4 px-5 py-[18px]">
          <AlertDialogDescription className="text-[13px] leading-normal text-pretty text-zinc-700">
            {period.label} becomes read-only for everyone. Only a platform admin can change grades after this. Outcome emails go
            to {course.studentCount} students.
          </AlertDialogDescription>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TILES.map((t) => (
              <div key={t.key} className={cn('rounded-[7px] border px-2.5 py-2', t.box)}>
                <div className={cn('text-[11.5px]', t.label_)}>{t.label}</div>
                <div className={cn('text-lg font-semibold', t.value)}>{counts[t.key]}</div>
              </div>
            ))}
          </div>
          {missingStudents > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2.5 text-[#78350f]">
              <TriangleAlert className="size-3.5 shrink-0 text-[#b45309]" strokeWidth={2.2} />
              <span className="flex-1">
                {missingStudents} student{missingStudents === 1 ? ' has' : 's have'} missing lesson grades.
              </span>
              {onOpenSheet && (
                <button onClick={onOpenSheet} className="font-medium underline underline-offset-3">
                  Open in sheet
                </button>
              )}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-line-soft px-5 py-3">
          <AlertDialogCancel variant="ghost" className="h-8 rounded-md px-3 text-[13px]">
            Cancel
          </AlertDialogCancel>
          <Button
            disabled={pending}
            onClick={onConfirm}
            className="h-8 rounded-md bg-red-600 px-3.5 text-[13px] text-white hover:bg-red-700"
          >
            <Lock className="size-3.5" strokeWidth={2.2} />
            {pending ? 'Closing…' : `Close ${period.label}`}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
