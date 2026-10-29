import type { TProgressToNextProps } from './types'

export function ProgressToNext({ from, target, score, color }: TProgressToNextProps) {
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
