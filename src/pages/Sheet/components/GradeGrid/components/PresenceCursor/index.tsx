import type { TPresenceCursorProps } from './types'

export function PresenceCursor({ name, box }: TPresenceCursorProps) {
  return (
    <div className="pointer-events-none absolute z-[6] shadow-[inset_0_0_0_2px_#2563eb] transition-all duration-300" style={box}>
      <span className="absolute -top-[17px] -left-0.5 flex h-4 items-center rounded-[3px_3px_3px_0] bg-presence px-1.5 text-[10.5px] font-medium whitespace-nowrap text-white">
        {name}
      </span>
    </div>
  )
}
