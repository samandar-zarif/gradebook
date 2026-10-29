import type { TBox } from '../../types'

/** Blue focus ring; the fill handle shows when the cell can be edited. */
export function ActiveCell({ box, handle }: { box: TBox; handle: boolean }) {
  return (
    <div className="pointer-events-none absolute z-[5] shadow-[inset_0_0_0_2px_#2563eb]" style={box}>
      {handle && <span className="absolute -right-1 -bottom-1 size-[7px] border-[1.5px] border-white bg-presence" />}
    </div>
  )
}
