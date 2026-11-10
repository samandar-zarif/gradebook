import { Fragment, useMemo, useState } from 'react'
import { useSavePermissions } from '@/features/permissions'
import { useRole } from '@/shared/auth'
import { PageTitle } from '@/shared/components'
import { useSaveShortcut } from '@/shared/hooks'
import { cn } from '@/shared/lib/cn'
import type { TAction, TScope, TTenantRole } from '@/shared/types'
import { ACTION_GROUPS, SCOPES } from '../../constants'
import { matrixGrid } from '../../utils'
import { SaveBar } from '../SaveBar'
import { ScopeCell } from '../ScopeCell'
import type { TPermissionMatrixProps } from './types'

export function PermissionMatrix({ roles, matrix, ceilings, actionScopes }: TPermissionMatrixProps) {
  const [draft, setDraft] = useState(matrix)
  const { role } = useRole()
  const save = useSavePermissions(role.tenantId!)
  const grid = matrixGrid(roles.length)

  const changes = useMemo(
    () =>
      roles.flatMap((r) =>
        ACTION_GROUPS.flatMap((g) => g.rows)
          .filter(({ action }) => draft[r.id][action] !== matrix[r.id][action])
          .map(({ action }) => ({ role: r, action })),
      ),
    [draft, matrix, roles],
  )
  const summary = roles
    .map((r) => {
      const actions = changes.filter((c) => c.role.id === r.id).map((c) => c.action)
      return actions.length ? `${r.name}: ${actions.join(', ')}` : null
    })
    .filter(Boolean)
    .join(' · ')

  const set = (roleId: TTenantRole['id'], action: TAction, scope: TScope) =>
    setDraft((d) => ({ ...d, [roleId]: { ...d[roleId], [action]: scope } }))

  const doSave = () => {
    if (changes.length && !save.isPending) save.mutate({ roles, matrix: draft })
  }
  useSaveShortcut(doSave)

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-7 py-[22px]">
        <PageTitle
          title="Roles and scopes"
          subtitle="Scopes limit each action to a user's own records, their assigned courses, or the whole tenant. Platform admin has every permission and isn't listed."
          actions={
            <div className="mr-2 hidden items-center gap-3 text-xs text-zinc-600 xl:flex">
              {SCOPES.map((s) => (
                <span key={s.id} className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className={cn('size-3.5 rounded-[3px]', s.swatch)} />
                  {s.label}
                </span>
              ))}
            </div>
          }
        />

        <div className="rounded-lg border" style={{ minWidth: 250 + roles.length * 170 }}>
          <div
            style={grid}
            className={cn('grid sticky -top-[22px] z-[3] h-[52px] items-center rounded-t-lg border-b bg-white shadow-[0_4px_8px_-6px_rgba(0,0,0,.15)]')}
          >
            <div className="px-3.5 text-xs font-medium text-zinc-500">Action</div>
            {roles.map((r) => (
              <div key={r.id} className="flex h-full flex-col justify-center gap-0.5 border-l border-line-soft px-2.5">
                <div className="font-semibold">{r.name}</div>
                <div className="text-[11.5px] text-zinc-400">
                  {r.members} member{r.members === 1 ? '' : 's'}
                </div>
              </div>
            ))}
          </div>
          {ACTION_GROUPS.map((g) => (
            <Fragment key={g.name}>
              <div className="flex h-7 items-center border-b border-line-soft bg-surface px-3.5 text-[11px] font-semibold tracking-[.04em] text-zinc-500">
                {g.name}
              </div>
              {g.rows.map(({ action, desc }) => (
                <div key={action} style={grid} className={cn('grid h-10 items-center border-b border-line-soft last:border-b-0')}>
                  <div className="flex min-w-0 flex-col gap-px px-3.5">
                    <span className="font-mono text-xs font-medium">{action}</span>
                    <span className="truncate text-[11.5px] text-zinc-400">{desc}</span>
                  </div>
                  {roles.map((r) => (
                    <div key={r.id} className="flex h-full items-center border-l border-line-soft px-[5px]">
                      <ScopeCell
                        action={action}
                        role={r}
                        value={draft[r.id][action]}
                        options={actionScopes[r.id][action] ?? []}
                        ceiling={ceilings[r.id][action]}
                        changed={draft[r.id][action] !== matrix[r.id][action]}
                        needsSheet={action !== 'view_sheet' && draft[r.id].view_sheet === 'none'}
                        onChange={(s) => set(r.id, action, s)}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </Fragment>
          ))}
        </div>
        <p className="text-xs text-zinc-500">
          This matrix is data in <code className="font-mono">role_permissions</code>. Every RLS policy calls{' '}
          <code className="font-mono">has_permission(action, course_id)</code>, so a change here takes effect in the database, not
          only in the UI.
        </p>
      </div>

      <SaveBar
        changeCount={changes.length}
        summary={summary}
        saved={save.isSuccess}
        pending={save.isPending}
        onDiscard={() => setDraft(matrix)}
        onSave={doSave}
      />
    </>
  )
}
