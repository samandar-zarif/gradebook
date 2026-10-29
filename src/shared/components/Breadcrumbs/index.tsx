import { Fragment } from 'react'
import type { TBreadcrumbsProps } from './types'

/** 52px breadcrumb bar at the top of most pages. */
export function Breadcrumbs({ items }: TBreadcrumbsProps) {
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
