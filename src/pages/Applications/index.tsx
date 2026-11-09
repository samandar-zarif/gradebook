import { useState } from 'react'
import { Breadcrumbs, PageTitle } from '@/shared/components'
import { cn } from '@/shared/lib/cn'
import { ApplicationDetail } from './components'
import { STATUS_CHIP } from './constants'
import { useApplications } from './hooks'

/** The platform admin's queue: pending first, newest first. */
export default function Applications() {
  const { data, isPending } = useApplications()
  const [pickedId, setPickedId] = useState<string>()
  const picked = data?.find((a) => a.id === pickedId) ?? data?.[0]
  const waiting = data?.filter((a) => a.status === 'pending').length ?? 0

  return (
    <>
      <Breadcrumbs items={['Gradebook', 'Applications']} />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-7 py-6">
        <PageTitle title="School applications" subtitle={isPending ? ' ' : `${waiting} waiting for review`} />
        {data?.length === 0 && <div className="py-6 text-center text-zinc-500">No applications yet.</div>}
        <div className="flex flex-col items-start gap-5 lg:flex-row">
          <div className="w-full overflow-hidden rounded-lg border lg:w-[380px]">
            {data?.map((a) => (
              <button
                key={a.id}
                onClick={() => setPickedId(a.id)}
                className={cn(
                  'flex w-full items-center gap-3 border-b border-line-soft px-3.5 py-2.5 text-left last:border-b-0 hover:bg-zinc-50',
                  a.id === picked?.id && 'bg-[#ececef] hover:bg-[#ececef]',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{a.school_name}</div>
                  <div className="truncate text-xs text-zinc-500">{a.applicant_email}</div>
                </div>
                <span className={cn('rounded-md border px-1.5 py-px text-[11px] font-medium capitalize', STATUS_CHIP[a.status])}>{a.status}</span>
              </button>
            ))}
          </div>
          {picked && (
            <div className="w-full min-w-0 flex-1">
              <ApplicationDetail key={picked.id} application={picked} />
            </div>
          )}
        </div>
      </div>
    </>
  )
}
