import { HEAD_H, NAME_W, ROW_H } from '../../constants'
import type { TBox, TPasted } from '../../types'

type TProps = { pasted: TPasted; box: TBox; colWidth: number; onUndo: () => void }

/** Dashed outline around the pasted block, with a count and an Undo button. */
export function PasteBadge({ pasted, box, colWidth, onUndo }: TProps) {
  return (
    <>
      <div className="pointer-events-none absolute z-[5] border-[1.5px] border-dashed border-presence" style={box} />
      <div
        className="absolute z-[7] flex h-6 items-center gap-2 rounded-md border border-[#bfdbfe] bg-white px-2 text-xs whitespace-nowrap text-[#1d4ed8] shadow-[0_4px_12px_-4px_rgba(37,99,235,.25)]"
        style={{ top: HEAD_H + pasted.r0 * ROW_H + 4, left: NAME_W + (pasted.c1 + 1) * colWidth + 7 }}
      >
        {pasted.count} cell{pasted.count === 1 ? '' : 's'} pasted
        {pasted.skipped > 0 && <span className="text-amber-700">· {pasted.skipped} skipped</span>}
        <button className="text-zinc-500 hover:text-zinc-900" onMouseDown={(e) => e.stopPropagation()} onClick={onUndo}>
          Undo
        </button>
        <span className="kbd border-zinc-200 text-zinc-500">Ctrl+Z</span>
      </div>
    </>
  )
}
