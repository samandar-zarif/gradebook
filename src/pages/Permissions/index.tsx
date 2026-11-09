import { usePermissions } from '@/features/permissions'
import { useRole } from '@/shared/auth'
import { Breadcrumbs } from '@/shared/components'
import { PermissionMatrix } from './components'

export default function Permissions() {
  const { role } = useRole()
  const { data } = usePermissions(role.tenantId)
  return (
    <>
      <Breadcrumbs items={[role.tenantName, 'Permissions']} />
      {data ? <PermissionMatrix key={JSON.stringify(data.matrix)} {...data} /> : <div className="p-7 text-zinc-400">Loading…</div>}
    </>
  )
}
