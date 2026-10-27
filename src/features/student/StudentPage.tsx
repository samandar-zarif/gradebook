import { useState } from 'react'
import { CalendarMinus2, ChevronDown, Gift, Lock } from 'lucide-react'
import { DemoBar } from '@/components/layout/DemoBar'
import { useBands, useSheet } from '@/data/queries'
import { BAND_META, bandFor, gradeKey, weightedTotal } from '@/data/scoring'
import type { Period, SheetData, ThresholdBand } from '@/data/types'
import { useRole } from '@/lib/role'
import { cn } from '@/lib/utils'
import { lessonsOf } from '../sheet/model'

// Demo: Aziz is enrolled in Cohort 7. In the real app RLS returns only his own grades
// (view_sheet = own), so this page never receives other students' rows.
const COURSE_ID = 'c7'
const STUDENT_ID = 'c7-s1'

export function StudentPage() {
  const sheet = useSheet(COURSE_ID)
  const bands = useBands(COURSE_ID)
  return (
    <div className="flex h-full flex-col bg-surface">
      <DemoBar />
      <div className="flex-1 overflow-auto">
        {sheet.data && bands.data ? <StudentView sheet={sheet.data} bands={bands.data} /> : <div className="p-8 text-center text-zinc-400">Loading…</div>}
      </div>
    </div>
  )
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

function StudentView({ sheet, bands }: { sheet: SheetData; bands: ThresholdBand[] }) {
  const { role } = useRole()
  const firstName = role.user.name.split(' ')[0]
  const [periodId, setPeriodId] = useState(() => (sheet.periods.find((p) => p.status === 'open') ?? sheet.periods[0]).id)
  const period = sheet.periods.find((p) => p.id === periodId)!
  const lessons = lessonsOf(sheet, period)
  const grade = (lessonId: string) => sheet.grades.get(gradeKey(STUDENT_ID, lessonId)) ?? null
  const hasGrades = lessons.some((l) => grade(l.id) != null)

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col pb-10 text-sm">
      <div className="flex flex-col gap-3.5 px-5 pt-5">
        <div className="flex items-center gap-2.5">
          <div className="flex-1">
            <div className="text-[12.5px] text-zinc-500">Kodlab Academy</div>
            <div className="text-[22px] font-semibold tracking-[-0.02em]">
              {greeting()}, {firstName}
            </div>
          </div>
          <span className="grid size-10 place-items-center rounded-full bg-zinc-200 text-[13px] font-semibold text-zinc-700">{role.user.initials}</span>
        </div>
        <button className="flex h-11 items-center gap-2.5 rounded-[10px] border bg-white px-3.5 text-left">
          <span className="size-2 rounded-[2px]" style={{ background: sheet.course.color }} />
          <span className="flex-1 font-medium">{sheet.course.name}</span>
          <ChevronDown className="size-3.5 text-zinc-500" strokeWidth={2.2} />
        </button>
        <div role="tablist" className="grid h-11 grid-cols-3 rounded-[10px] bg-[#f1f1f3] p-[3px]">
          {sheet.periods.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={p.id === periodId}
              onClick={() => setPeriodId(p.id)}
              className={cn('rounded-lg text-zinc-500', p.id === periodId && 'bg-white font-semibold text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,.08)]')}
            >
              {p.month}
            </button>
          ))}
        </div>
      </div>

      {hasGrades ? (
        <PeriodView sheet={sheet} bands={bands} period={period} grade={grade} />
      ) : (
        <EmptyMonth
          period={period}
          fallback={sheet.periods.find((p) => p.status === 'open')}
          onFallback={(id) => setPeriodId(id)}
        />
      )}
    </div>
  )
}

function PeriodView({
  sheet,
  bands,
  period,
  grade,
}: {
  sheet: SheetData
  bands: ThresholdBand[]
  period: Period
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

      {band && meta && (
        <div className="px-5 pt-5">
          {closed ? (
            <div className={cn('flex gap-3 rounded-xl border p-3.5', band.kind === 'none' ? 'border-zinc-200 bg-white' : meta.badge)}>
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px]" style={{ background: meta.bar }}>
                <Gift className="size-[18px]" style={{ color: meta.text }} />
              </span>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold" style={{ color: meta.text }}>
                  {meta.name} · {band.min}–{band.max}
                </span>
                {band.label && <span className="text-[15px] font-semibold text-pretty text-zinc-900">{band.label}</span>}
                <span className="text-[13px] text-pretty text-zinc-600">
                  {band.kind === 'none' ? 'No reward or penalty this month.' : `Earned with a ${period.label} total of ${score}.`} Confirmation sent by
                  email on {period.closedAt?.split(',')[0]}.
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 rounded-xl border bg-white p-3.5">
              <span className="flex h-[22px] w-fit items-center rounded-md border bg-zinc-100 px-2 text-xs text-zinc-600">
                {meta.name} · {band.min}–{band.max}
              </span>
              {next ? (
                <>
                  <div className="text-[15px] font-semibold text-pretty">
                    {next.min - score} point{next.min - score === 1 ? '' : 's'} from {BAND_META[next.kind].name}
                  </div>
                  <div className="text-[13px] text-pretty text-zinc-600">
                    A total of {next.min} or more earns {next.label || BAND_META[next.kind].name}.
                  </div>
                  <ProgressToNext from={band.min} target={next.min} score={score} color={BAND_META[next.kind].swatch} />
                  <div className="relative h-4 text-[11.5px] text-zinc-400">
                    <span className="absolute left-0">{band.min}</span>
                    <span
                      className="absolute -translate-x-1/2 whitespace-nowrap"
                      style={{ left: `${((next.min - band.min) / (100 - band.min || 1)) * 100}%`, color: BAND_META[next.kind].text }}
                    >
                      {next.min} {BAND_META[next.kind].name}
                    </span>
                    <span className="absolute right-0">100</span>
                  </div>
                </>
              ) : (
                <div className="text-[15px] font-semibold">You're in the top band. Keep it up!</div>
              )}
            </div>
          )}
        </div>
      )}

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

function ProgressToNext({ from, target, score, color }: { from: number; target: number; score: number; color: string }) {
  const span = 100 - from || 1
  const at = (v: number) => `${((v - from) / span) * 100}%`
  return (
    <div
      className="relative mt-1.5 h-1.5 rounded-[3px]"
      style={{ background: `linear-gradient(90deg,#e4e4e7 0 ${at(target)},#bbf7d0 ${at(target)} 100%)` }}
    >
      <span className="absolute -top-1 h-3.5 w-0.5" style={{ left: at(target), background: color }} />
      <span
        className="absolute -top-[5px] size-4 -translate-x-1/2 rounded-full border-[3px] border-white bg-brand-500 shadow-[0_1px_3px_rgba(0,0,0,.2)]"
        style={{ left: at(Math.max(from, Math.min(100, score))) }}
      />
    </div>
  )
}

function LessonRow({ title, meta, score, muted }: { title: string; meta: string; score: string; muted?: boolean }) {
  return (
    <div className={cn('flex h-[52px] items-center gap-3 border-b border-line-soft px-3.5 last:border-b-0', muted && 'text-zinc-400')}>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{title}</div>
        <div className="text-xs text-zinc-400">{meta}</div>
      </div>
      <span className="text-base font-semibold">{score}</span>
    </div>
  )
}

function EmptyMonth({ period, fallback, onFallback }: { period: Period; fallback?: Period; onFallback: (id: string) => void }) {
  return (
    <div className="flex flex-col items-center gap-3.5 px-10 pt-20 pb-20 text-center">
      <div className="grid size-[120px] place-items-center rounded-full border-2 border-dashed border-zinc-300 bg-white">
        <CalendarMinus2 className="size-11 text-zinc-400" strokeWidth={1.5} />
      </div>
      <div className="text-[17px] font-semibold text-pretty">{period.label} grades aren't published yet</div>
      <div className="leading-normal text-pretty text-zinc-500">
        Scores appear here once your teacher publishes the first graded lesson of the month.
      </div>
      {fallback && fallback.id !== period.id && (
        <button onClick={() => onFallback(fallback.id)} className="mt-1.5 h-11 rounded-[10px] border bg-white px-4 font-medium hover:bg-zinc-50">
          See {fallback.label}
        </button>
      )}
    </div>
  )
}
