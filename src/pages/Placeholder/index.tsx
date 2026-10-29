import { Breadcrumbs } from '@/shared/components'
import { useRole } from '@/shared/auth'
import type { TPlaceholderProps } from './types'

/** Routes that exist in the nav but are built in later phases. */
export default function Placeholder({ title, phase }: TPlaceholderProps) {
  const { role } = useRole()
  return (
    <>
      <Breadcrumbs items={[role.key === 'admin' ? 'Gradebook' : 'Kodlab Academy', title]} />
      <div className="grid flex-1 place-items-center p-8">
        <div className="flex max-w-sm flex-col items-center gap-2 text-center">
          <div className="text-base font-semibold">{title}</div>
          <div className="text-pretty text-zinc-500">Not designed yet. Planned for {phase}.</div>
        </div>
      </div>
    </>
  )
}
