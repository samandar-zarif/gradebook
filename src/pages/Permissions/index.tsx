import { usePermissions } from '@/features/permissions'
import { Breadcrumbs } from '@/shared/components'
import { PermissionMatrix } from './components'

export default function Permissions() {
  const { data } = usePermissions()
  return (
    <>
      <Breadcrumbs items={['Kodlab Academy', 'Permissions']} />
      {data ? <PermissionMatrix key={JSON.stringify(data.matrix)} {...data} /> : <div className="p-7 text-zinc-400">Loading…</div>}
    </>
  )
}
