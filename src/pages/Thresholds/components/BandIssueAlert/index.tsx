import { CircleAlert } from 'lucide-react'
import { formatRange, type TBandIssue } from '@/features/grading'
import { describeIssue, type TBandFix } from '../../utils'

type TProps = {
  issues: TBandIssue[]
  rows: { total: number | null }[]
  fix?: TBandFix
  canEdit: boolean
  onFix: (fix: TBandFix) => void
}

export function BandIssueAlert({ issues, rows, fix, canEdit, onFix }: TProps) {
  const issue = issues[0]
  return (
    <div className="mx-5 mt-4 flex items-center gap-2.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2.5">
      <CircleAlert className="size-4 shrink-0 text-red-600" />
      <div className="flex-1 text-[#7f1d1d]">
        <span className="font-semibold text-[#991b1b]">
          {issue.type === 'gap' ? 'Gap' : 'Overlap'} at {formatRange(issue.from, issue.to)}.
        </span>{' '}
        {describeIssue(issue, rows)}
        {issues.length > 1 && ` ${issues.length - 1} more problem${issues.length > 2 ? 's' : ''}.`}
      </div>
      {fix && canEdit && (
        <button
          type="button"
          onClick={() => onFix(fix)}
          className="h-[26px] shrink-0 rounded-md border border-[#fecaca] bg-white px-2.5 text-xs font-medium text-[#991b1b] hover:bg-red-50"
        >
          {fix.label}
        </button>
      )}
    </div>
  )
}
