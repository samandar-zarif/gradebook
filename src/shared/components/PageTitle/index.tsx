import type { ReactNode } from 'react'

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex items-end gap-3">
      <div className="flex flex-1 flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-[-0.01em]">{title}</h1>
        {subtitle && <div className="text-[13px] text-zinc-500">{subtitle}</div>}
      </div>
      {actions}
    </div>
  )
}
