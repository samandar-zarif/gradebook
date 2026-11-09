import { Link } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { PATHS } from '@/shared/constants'
import type { TClosedBannerProps } from './types'

export function ClosedBanner({ period }: TClosedBannerProps) {
  return (
    <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-[#fde68a] bg-[#fffbeb] px-5 py-2 text-[#78350f]">
      <Lock className="size-[15px] text-[#b45309]" strokeWidth={2.2} />
      <span className="font-semibold">{period.label} is closed. A grade changes only through a correction with a reason.</span>
      <div className="flex-1" />
      <span className="text-[12.5px] text-[#92400e]">
        Closed {period.closedAt} by {period.closedBy}
      </span>
      <Link to={PATHS.audit} className="font-medium underline underline-offset-3">
        View audit log
      </Link>
    </div>
  )
}
