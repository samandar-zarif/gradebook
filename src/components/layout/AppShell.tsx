import { Fragment, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { DemoBar } from './DemoBar'
import { Sidebar } from './Sidebar'

export function AppShell() {
  return (
    <div className="flex h-full flex-col">
      <DemoBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative flex min-w-0 flex-1 flex-col text-[13px]">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** 52px breadcrumb bar at the top of most pages. */
export function Breadcrumbs({ items }: { items: ReactNode[] }) {
  return (
    <div className="flex h-[52px] shrink-0 items-center gap-3 border-b border-line px-6 text-[13px] text-zinc-500">
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="text-zinc-300">/</span>}
          {i === items.length - 1 ? <span className="font-medium text-zinc-900">{item}</span> : item}
        </Fragment>
      ))}
    </div>
  )
}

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
