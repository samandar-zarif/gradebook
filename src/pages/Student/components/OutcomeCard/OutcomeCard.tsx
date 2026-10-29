import { Gift } from 'lucide-react'
import { BAND_META } from '@/features/grading'
import { cn } from '@/shared/lib/cn'
import type { TPeriod, TThresholdBand } from '@/shared/types'
import { ProgressToNext } from '../ProgressToNext'

export function OutcomeCard({
  band,
  next,
  period,
  score,
  closed,
}: {
  band: TThresholdBand
  next?: TThresholdBand
  period: TPeriod
  score: number
  closed: boolean
}) {
  const meta = BAND_META[band.kind]
  return (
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
  )
}
