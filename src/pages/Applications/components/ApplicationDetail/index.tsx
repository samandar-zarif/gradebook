import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { SIZE_LABEL, STATUS_CHIP } from '../../constants'
import { useDecideApplication } from '../../hooks'
import type { TApplicationDetailProps } from './types'

/** CONTEXT moderator checks: the link is real and active, the name matches it, the email fits, not a duplicate. */
export function ApplicationDetail({ application: a }: TApplicationDetailProps) {
  const decide = useDecideApplication()
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const pending = a.status === 'pending'

  return (
    <div className="flex flex-col gap-4 rounded-[10px] border p-5">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div className="text-base font-semibold">{a.school_name}</div>
          <a href={a.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#4b2fd9] hover:underline">
            {a.website} <ExternalLink className="size-3" />
          </a>
        </div>
        <span className={cn('rounded-md border px-2 py-0.5 text-xs font-medium capitalize', STATUS_CHIP[a.status])}>{a.status}</span>
      </div>
      <dl className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-2">
        <dt className="text-zinc-500">Applicant</dt>
        <dd>
          {a.applicant_name || '—'} · {a.applicant_email}
        </dd>
        <dt className="text-zinc-500">Students</dt>
        <dd>{SIZE_LABEL[a.size] ?? a.size}</dd>
        <dt className="text-zinc-500">Courses</dt>
        <dd className="text-pretty whitespace-pre-line">{a.courses}</dd>
        {a.notes && (
          <>
            <dt className="text-zinc-500">Notes</dt>
            <dd className="text-pretty whitespace-pre-line">{a.notes}</dd>
          </>
        )}
        {a.rejection_reason && (
          <>
            <dt className="text-zinc-500">Rejected because</dt>
            <dd className="text-pretty">{a.rejection_reason}</dd>
          </>
        )}
      </dl>

      {pending && !rejecting && (
        <div className="flex gap-2">
          <Button disabled={decide.isPending} onClick={() => decide.mutate({ id: a.id, approve: true })}>
            {decide.isPending ? 'Approving…' : 'Approve and create the school'}
          </Button>
          <Button variant="outline" onClick={() => setRejecting(true)}>
            Reject…
          </Button>
        </div>
      )}
      {pending && rejecting && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            decide.mutate({ id: a.id, approve: false, reason: reason.trim() })
          }}
        >
          <Label htmlFor="reason">Reason (the applicant sees it and can fix the application)</Label>
          <Textarea id="reason" autoFocus rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" variant="destructive" disabled={!reason.trim() || decide.isPending}>
              {decide.isPending ? 'Rejecting…' : 'Reject application'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setRejecting(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
