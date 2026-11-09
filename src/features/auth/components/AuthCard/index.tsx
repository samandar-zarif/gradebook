import type { TAuthCardProps } from './types'

/** The centered card of the signed-out screens. */
export function AuthCard({ title, subtitle, children, footer }: TAuthCardProps) {
  return (
    <div className="flex min-h-full items-center justify-center bg-surface px-4 py-10 text-[13px]">
      <div className="flex w-full max-w-[380px] flex-col gap-4">
        <div className="flex items-center gap-2 font-semibold">
          <span className="grid size-6 place-items-center rounded-md bg-zinc-900 text-xs text-white">G</span>
          Gradebook
        </div>
        <div className="flex flex-col gap-5 rounded-xl border bg-white p-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-lg font-semibold">{title}</h1>
            {subtitle && <div className="text-pretty text-zinc-600">{subtitle}</div>}
          </div>
          {children}
        </div>
        {footer && <div className="text-center text-zinc-500">{footer}</div>}
      </div>
    </div>
  )
}
