import { Lock } from 'lucide-react'
import { BAND_META, bandFor, lessonsOf } from '@/features/grading'
import type { TPeriod, TSheetData, TThresholdBand } from '@/shared/types'
import { weightedTotal } from '@/shared/utils'
import { STUDENT_ID } from '../../constants'
import { LessonRow } from '../LessonRow'
import { OutcomeCard } from '../OutcomeCard'

export function PeriodView({
  sheet,
  bands,
  period,
  grade,
}: {
  sheet: TSheetData
  bands: TThresholdBand[]
  period: TPeriod
  grade: (lessonId: string) => number | null
}) {
  const lessons = lessonsOf(sheet, period)
  const total = weightedTotal(STUDENT_ID, lessons, sheet.grades) ?? 0
  const score = Math.round(total)
  const band = bandFor(total, bands)
  const meta = band ? BAND_META[band.kind] : undefined
  const closed = period.status === 'closed'
  const graded = lessons.filter((l) => grade(l.id) != null)
  const ungraded = lessons.filter((l) => grade(l.id) == null)
  const ringColor = closed && meta ? meta.swatch : '#5b3df5'

  const next = band ? [...bands].filter((b) => b.min > band.max).sort((a, b) => a.min - b.min)[0] : undefined

  return (
    <>
      <div className="flex flex-col items-center gap-2.5 px-5 pt-6">
        <div
          className="grid size-44 place-items-center rounded-full"
          style={{ background: `conic-gradient(${ringColor} 0 ${score}%, #e4e4e7 ${score}% 100%)` }}
          role="img"
          aria-label={`${period.label} total ${score}`}
        >
          <div className="flex size-[156px] flex-col items-center justify-center rounded-full bg-surface">
            <span className="text-[52px] leading-none font-semibold tracking-[-0.03em]">{score}</span>
            <span className="mt-1 text-[12.5px] text-zinc-500">{closed ? `${period.label} · final` : `${period.label} so far`}</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[13px] text-zinc-500">
          {closed ? (
            <>
              <Lock className="size-3" strokeWidth={2.4} />
              Closed {period.closedAt?.split(',')[0]} · {lessons.length} lessons
            </>
          ) : (
            `${graded.length} of ${lessons.length} lessons graded · weighted`
          )}
        </div>
      </div>

      {band && meta && <OutcomeCard band={band} next={next} period={period} score={score} closed={closed} />}

      <div className="flex flex-col gap-2 px-5 pt-5">
        <div className="font-semibold">Lessons</div>
        <div className="overflow-hidden rounded-xl border bg-white">
          {[...graded].reverse().map((l) => (
            <LessonRow key={l.id} title={`L${l.number} · ${l.title}`} meta={`${l.date} · ×${l.weight}`} score={String(grade(l.id))} />
          ))}
          {ungraded.map((l) => (
            <LessonRow key={l.id} muted title={`L${l.number} · ${l.title}`} meta={`${l.date} · ×${l.weight} · not graded yet`} score="—" />
          ))}
        </div>
      </div>
    </>
  )
}
