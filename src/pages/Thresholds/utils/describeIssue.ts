import { formatRange, type TBandIssue } from '@/features/grading'

export function describeIssue(issue: TBandIssue, rows: { total: number | null }[]) {
  const n = rows.filter((r) => r.total != null && Math.round(r.total) >= issue.from && Math.round(r.total) <= issue.to).length
  const who = n === 0 ? 'No students currently sit there.' : `${n} student${n === 1 ? ' currently sits' : 's currently sit'} there.`
  return issue.type === 'gap'
    ? `No band covers a score of ${formatRange(issue.from, issue.to)}. ${who}`
    : `Two bands both cover ${formatRange(issue.from, issue.to)}. ${who}`
}
