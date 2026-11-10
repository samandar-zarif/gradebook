import { useState, type KeyboardEvent } from 'react'
import { ChevronDown, Lock } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { OWN_MEANING, RANK, SCOPES } from '../../constants'
import type { TScopeCellProps } from './types'

export function ScopeCell({
  action,
  role,
  value,
  options,
  ceiling,
  changed,
  needsSheet,
  onChange,
}: TScopeCellProps) {
  const [open, setOpen] = useState(false)
  const scope = SCOPES.find((s) => s.id === value)!
  const locked = ceiling === 'none'

  // The head isn't in the matrix: has_permission always allows the head, and the database refuses head cells
  if (role.kind === 'head') {
    return (
      <div
        title="The head teacher can do everything in this school. This can't be changed."
        className="hatch flex h-[30px] flex-1 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium text-brand-700"
      >
        <Lock className="size-3" strokeWidth={2.4} />
        Full access
      </div>
    )
  }

  if (needsSheet && !locked) {
    return (
      <div
        title="This role can't see the sheet (view_sheet is None), so this action does nothing. Set view_sheet first."
        className="hatch flex h-[30px] flex-1 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium text-zinc-400"
      >
        <Lock className="size-3" strokeWidth={2.4} />
        Needs view_sheet
      </div>
    )
  }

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

  const allowed = SCOPES.filter((s) => options.includes(s.id))

  // Digits pick by rank (0 = none … 3 = tenant), so a key means the same scope in every row
  const pick = (e: KeyboardEvent) => {
    const s = e.key.length === 1 ? allowed.find((a) => String(RANK[a.id]) === e.key) : undefined
    if (s && RANK[s.id] <= RANK[ceiling]) {
      e.preventDefault()
      onChange(s.id)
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
        {allowed.map((s) => {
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
                <span className="text-[11.5px] text-zinc-400">{above ? 'Above the platform ceiling' : s.id === 'own' ? (OWN_MEANING[action] ?? s.desc) : s.desc}</span>
              </span>
              <span className="font-mono text-[10.5px] leading-[18px] text-zinc-400">{RANK[s.id]}</span>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
