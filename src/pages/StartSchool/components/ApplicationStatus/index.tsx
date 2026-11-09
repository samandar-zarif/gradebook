import { Button } from '@/shared/ui/button'
import type { TApplicationStatusProps } from './types'

/** Pending: locked until a platform admin decides (CONTEXT). */
export function ApplicationStatus({ application: a, onCheck, checking }: TApplicationStatusProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg border bg-surface px-3.5 py-3">
        <div className="font-medium">{a.school_name}</div>
        <div className="text-zinc-500">{a.website}</div>
      </div>
      <div className="text-pretty text-zinc-600">
        We check that the link is real and matches the school. The decision shows up here.
      </div>
      <Button variant="outline" onClick={onCheck} disabled={checking}>
        {checking ? 'Checking…' : 'Check again'}
      </Button>
    </div>
  )
}
