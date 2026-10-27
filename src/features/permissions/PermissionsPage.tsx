import { Fragment, useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { ChevronDown, Lock } from 'lucide-react'
import { Breadcrumbs, PageTitle } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { usePermissions, useSavePermissions } from '@/data/queries'
import type { Action, PermissionMatrix, Scope, TenantRole } from '@/data/types'
import { cn } from '@/lib/utils'

const SCOPES: { id: Scope; label: string; desc: string; cell: string; swatch: string }[] = [
  { id: 'none', label: 'None', desc: 'Action hidden for this role', cell: 'bg-surface text-zinc-400', swatch: 'bg-surface border border-[#ececef]' },
  { id: 'own', label: 'Own', desc: 'Only records they created', cell: 'bg-brand-50 text-brand-500', swatch: 'bg-brand-50' },
  { id: 'assigned_courses', label: 'Assigned courses', desc: 'Courses they are staffed on', cell: 'bg-brand-200 text-brand-700', swatch: 'bg-brand-200' },
  { id: 'tenant', label: 'Tenant', desc: 'Every course in the academy', cell: 'bg-brand-300 text-brand-800', swatch: 'bg-brand-300' },
]
const RANK: Record<Scope, number> = { none: 0, own: 1, assigned_courses: 2, tenant: 3 }

const GROUPS: { name: string; rows: { action: Action; desc: string }[] }[] = [
  {
    name: 'GRADES',
    rows: [
      { action: 'view_sheet', desc: 'See the grading sheet' },
      { action: 'edit_grades', desc: 'Change scores in open periods' },
      { action: 'close_month', desc: 'Lock a period and send outcomes' },
    ],
  },
  {
    name: 'COURSE',
    rows: [
      { action: 'manage_students', desc: 'Enroll, move and remove students' },
      { action: 'manage_lessons', desc: 'Add lessons, dates and weights' },
      { action: 'edit_thresholds', desc: 'Change outcome bands' },
    ],
  },
  {
    name: 'ADMIN',
    rows: [
      { action: 'view_audit_log', desc: 'Read the change history' },
      { action: 'manage_roles', desc: 'Edit this matrix' },
    ],
  },
]

const GRID = 'grid grid-cols-[250px_repeat(3,minmax(170px,1fr))]'

export function PermissionsPage() {
  const { data } = usePermissions()
  return (
    <>
      <Breadcrumbs items={['Kodlab Academy', 'Permissions']} />
      {data ? <Matrix key={JSON.stringify(data.matrix)} {...data} /> : <div className="p-7 text-zinc-400">Loading…</div>}
    </>
  )
}

function Matrix({ roles, matrix, ceilings }: { roles: TenantRole[]; matrix: PermissionMatrix; ceilings: PermissionMatrix }) {
  const [draft, setDraft] = useState(matrix)
  const save = useSavePermissions()

  const changes = useMemo(
    () =>
      roles.flatMap((r) =>
        GROUPS.flatMap((g) => g.rows)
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

  const set = (role: TenantRole['id'], action: Action, scope: Scope) =>
    setDraft((d) => ({ ...d, [role]: { ...d[role], [action]: scope } }))

  const doSave = () => changes.length && !save.isPending && save.mutate(draft)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        doSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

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

        <div className="min-w-[760px] rounded-lg border">
          <div
            className={cn(GRID, 'sticky -top-[22px] z-[3] h-[52px] items-center rounded-t-lg border-b bg-white shadow-[0_4px_8px_-6px_rgba(0,0,0,.15)]')}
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
          {GROUPS.map((g) => (
            <Fragment key={g.name}>
              <div className="flex h-7 items-center border-b border-line-soft bg-surface px-3.5 text-[11px] font-semibold tracking-[.04em] text-zinc-500">
                {g.name}
              </div>
              {g.rows.map(({ action, desc }) => (
                <div key={action} className={cn(GRID, 'h-10 items-center border-b border-line-soft last:border-b-0')}>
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
                        ceiling={ceilings[r.id][action]}
                        changed={draft[r.id][action] !== matrix[r.id][action]}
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

      <div className="flex h-[52px] shrink-0 items-center gap-3 border-t bg-white pr-5 pl-7 shadow-[0_-6px_16px_-10px_rgba(0,0,0,.15)]">
        {changes.length ? (
          <>
            <span className="flex items-center gap-2 font-semibold whitespace-nowrap">
              <span className="size-2 rounded-full bg-amber-500" />
              {changes.length} change{changes.length === 1 ? '' : 's'}
            </span>
            <span className="truncate text-zinc-500">{summary}</span>
          </>
        ) : (
          <span className="text-zinc-500">{save.isSuccess ? 'Saved' : 'No unsaved changes'}</span>
        )}
        <div className="flex-1" />
        <Button variant="ghost" className="h-[30px] rounded-md px-3 text-[13px]" disabled={!changes.length} onClick={() => setDraft(matrix)}>
          Discard
        </Button>
        <Button className="h-[30px] gap-2 rounded-md px-3 text-[13px]" disabled={!changes.length || save.isPending} onClick={doSave}>
          {save.isPending ? 'Saving…' : 'Save'}
          <span className="kbd border-[#7c64f7] text-[#ddd5ff]">⌘S</span>
        </Button>
      </div>
    </>
  )
}

function ScopeCell({
  action,
  role,
  value,
  ceiling,
  changed,
  onChange,
}: {
  action: Action
  role: TenantRole
  value: Scope
  ceiling: Scope
  changed: boolean
  onChange: (s: Scope) => void
}) {
  const [open, setOpen] = useState(false)
  const scope = SCOPES.find((s) => s.id === value)!
  const locked = ceiling === 'none'

  if (locked) {
    return (
      <div
        title="The platform ceiling doesn't allow this action for this role"
        className="hatch flex h-[30px] flex-1 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium text-zinc-400"
      >
        <Lock className="size-3" strokeWidth={2.4} />
        {scope.label}
      </div>
    )
  }

  const pick = (e: KeyboardEvent) => {
    const i = Number(e.key)
    if (e.key.length === 1 && i >= 0 && i <= 3 && RANK[SCOPES[i].id] <= RANK[ceiling]) {
      e.preventDefault()
      onChange(SCOPES[i].id)
      setOpen(false)
    }
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        className={cn(
          'relative flex h-[30px] min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium shadow-[inset_0_0_0_1px_rgba(0,0,0,.03)] outline-none',
          'focus-visible:shadow-[0_0_0_3px_rgba(91,61,245,.18)] data-[state=open]:shadow-[0_0_0_3px_rgba(91,61,245,.18)]',
          scope.cell,
          changed && 'shadow-[inset_0_0_0_1.5px_#f59e0b]',
          changed && 'data-[state=open]:shadow-[inset_0_0_0_1.5px_#f59e0b,0_0_0_3px_rgba(91,61,245,.18)]',
        )}
      >
        <span className="flex-1 truncate text-left">{scope.label}</span>
        <ChevronDown className="size-3 opacity-60" strokeWidth={2.2} />
        {changed && <span className="absolute -top-[3px] -right-[3px] size-2 rounded-full border-2 border-white bg-amber-500" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[250px]" sideOffset={6} onKeyDown={pick}>
        <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-[11px] font-medium text-zinc-400">
          {action} · {role.name}
        </DropdownMenuLabel>
        {SCOPES.map((s, i) => {
          const above = RANK[s.id] > RANK[ceiling]
          return (
            <DropdownMenuItem
              key={s.id}
              disabled={above}
              onSelect={() => onChange(s.id)}
              className={cn('items-start gap-2 px-2 py-1.5 text-[13px]', s.id === value && 'bg-zinc-100')}
            >
              <span className="w-3.5 shrink-0 leading-[18px]">{s.id === value ? '✓' : ''}</span>
              <span className={cn('mt-[3px] size-3 shrink-0 rounded-[3px]', s.swatch)} />
              <span className="flex flex-1 flex-col gap-px">
                <span>{s.label}</span>
                <span className="text-[11.5px] text-zinc-400">{above ? 'Above the platform ceiling' : s.desc}</span>
              </span>
              <span className="font-mono text-[10.5px] leading-[18px] text-zinc-400">{i}</span>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
