import type { ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { BAND_META, BAND_ORDER, type TOutcomeCounts } from '@/features/grading'
import type { TPeriod } from '@/shared/types'
import { Button } from '@/shared/ui/button'

type TProps = {
  period: TPeriod
  gradedCount: number
  lessonCount: number
  studentCount: number
  missingStudents: number
  counts: TOutcomeCounts
  canClose: boolean
  onClose: () => void
}

export function MonthPanel({ period, gradedCount, lessonCount, studentCount, missingStudents, counts, canClose, onClose }: TProps) {
  const totalSegments = Object.values(counts).reduce((a, b) => a + b, 0) || 1
  const open = period.status === 'open'
  return (
    <aside className="flex w-full shrink-0 flex-col gap-3.5 rounded-[10px] border p-4 lg:w-80">
      <div className="flex items-center gap-2">
        <div className="flex-1 text-base font-semibold">{period.label}</div>
        {open ? (
          <span className="flex h-[22px] items-center gap-1.5 rounded-[5px] border border-[#bbf7d0] bg-[#ecfdf3] px-2 text-xs font-medium text-[#15803d]">
            <span className="size-1.5 rounded-full bg-green-600" />
            Open
          </span>
        ) : (
          <span className="flex h-[22px] items-center gap-1.5 rounded-[5px] border bg-zinc-100 px-2 text-xs font-medium text-zinc-600">
            <Lock className="size-3" />
            Closed
          </span>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Stat label="Lessons graded" value={`${gradedCount} of ${lessonCount}`} />
        <Stat label="Missing grades" value={<span className={missingStudents ? 'text-[#b45309]' : ''}>{missingStudents} students</span>} />
        <Stat label="Students" value={studentCount} />
      </div>
      <div className="flex flex-col gap-2">
        <div className="text-xs text-zinc-500">{open ? 'Projected outcomes' : 'Issued outcomes'}</div>
        <div className="flex h-2 gap-0.5 overflow-hidden rounded">
          {BAND_ORDER.map((k) => (
            <div key={k} style={{ width: `${(counts[k] / totalSegments) * 100}%`, background: BAND_META[k].swatch }} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          {(['gift', 'none', 'warning', 'penalty'] as const).map((k) => (
            <span key={k} className="flex justify-between">
              <span style={{ color: k === 'none' ? '#71717a' : BAND_META[k].text }}>{BAND_META[k].name}</span>
              <span>{counts[k]}</span>
            </span>
          ))}
        </div>
      </div>
      {open && canClose && (
        <Button className="h-[34px] rounded-md text-[13px]" onClick={onClose}>
          <Lock className="size-[13px]" strokeWidth={2.2} />
          Close {period.label}…
        </Button>
      )}
      <div className="text-xs text-pretty text-zinc-500">
        {open
          ? canClose
            ? 'Asks for one confirmation. The month becomes read-only.'
            : "Your role doesn't have close_month for this course."
          : `Closed ${period.closedAt} by ${period.closedBy}.`}
      </div>
    </aside>
  )
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between">
      <span className="text-zinc-500">{label}</span>
      <span>{value}</span>
    </div>
  )
}
