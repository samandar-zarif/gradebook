import type { VirtualItem } from '@tanstack/react-virtual'
import { cn } from '@/shared/lib/cn'
import type { TLesson } from '@/shared/types'
import { HEAD_H, NAME_W, OUTCOME_W, TOTAL_W } from '../../constants'
import type { TCellMode } from '../../types'

type TProps = {
  lessons: TLesson[]
  vColItems: VirtualItem[]
  leftPad: number
  rightPad: number
  colWidth: number
  modeOf: (lesson: TLesson) => TCellMode
  activeCol: number
  totalSub: string
  outcomeSub: string
}

export function GridHeader({ lessons, vColItems, leftPad, rightPad, colWidth, modeOf, activeCol, totalSub, outcomeSub }: TProps) {
  return (
    <div className="sticky top-0 z-20 flex border-b bg-surface" style={{ height: HEAD_H }}>
      <div
        className="sticky left-0 z-10 flex shrink-0 items-end bg-surface pr-2.5 pb-[7px] pl-[42px] text-xs font-medium text-zinc-500 shadow-[inset_-1px_0_0_#e4e4e7,4px_0_8px_-6px_rgba(0,0,0,.18)]"
        style={{ width: NAME_W }}
      >
        Student
      </div>
      <div className="shrink-0" style={{ width: leftPad }} />
      {vColItems.map((vc) => {
        const l = lessons[vc.index]
        const mode = modeOf(l)
        const focus = vc.index === activeCol
        return (
          <div
            key={vc.key}
            title={`L${l.number} · ${l.title}`}
            className={cn(
              'flex shrink-0 flex-col items-end justify-center overflow-hidden border-r border-[#ececef] px-[5px] leading-[1.3] text-zinc-900',
              mode === 'locked' && 'hatch text-zinc-500',
              mode === 'future' && 'text-zinc-400',
              focus && 'bg-[#eff6ff] text-[#1d4ed8]',
            )}
            style={{ width: colWidth }}
          >
            <span className="flex items-baseline gap-0.5 text-xs font-semibold whitespace-nowrap">
              <span>L{l.number}</span>
              {l.weight > 1 && <span className="text-[9.5px] font-medium text-zinc-500">×{l.weight}</span>}
            </span>
            <span className="text-[10.5px] whitespace-nowrap text-zinc-400">{l.date}</span>
          </div>
        )
      })}
      <div className="shrink-0 grow" style={{ width: rightPad }} />
      <div
        className="sticky z-10 flex shrink-0 flex-col items-end justify-center bg-surface px-2.5 leading-[1.3] shadow-[inset_1px_0_0_#e4e4e7,-4px_0_8px_-6px_rgba(0,0,0,.18)]"
        style={{ width: TOTAL_W, right: OUTCOME_W }}
      >
        <span className="text-xs font-semibold">Total</span>
        <span className="text-[10.5px] text-zinc-400">{totalSub}</span>
      </div>
      <div
        className="sticky right-0 z-10 flex shrink-0 flex-col justify-center border-l border-[#ececef] bg-surface px-2.5 leading-[1.3]"
        style={{ width: OUTCOME_W }}
      >
        <span className="text-xs font-semibold">Outcome</span>
        <span className="text-[10.5px] text-zinc-400">{outcomeSub}</span>
      </div>
    </div>
  )
}
