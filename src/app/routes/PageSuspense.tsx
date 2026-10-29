import { Suspense, type ReactNode } from 'react'

export function PageSuspense({ children }: { children: ReactNode }) {
  return <Suspense fallback={<div className="p-7 text-[13px] text-zinc-400">Loading…</div>}>{children}</Suspense>
}
