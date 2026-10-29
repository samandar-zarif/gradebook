import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { ROLE_ORDER, ROLES, useRole } from '@/shared/auth'
import type { TRoleKey } from '@/shared/types'

export function DemoBar() {
  const { role, setRole } = useRole()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const switchTo = (key: TRoleKey) => {
    setRole(key)
    setOpen(false)
    navigate(ROLES[key].home)
  }

  // ⌘J toggles the menu, ⌘1–4 switch role directly.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return
      if (e.key.toLowerCase() === 'j') {
        e.preventDefault()
        setOpen((o) => !o)
      } else if (/^[1-4]$/.test(e.key)) {
        e.preventDefault()
        switchTo(ROLE_ORDER[Number(e.key) - 1])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="relative z-50 flex h-9 w-full shrink-0 items-center gap-3 bg-zinc-900 px-3.5 text-[12.5px] text-zinc-200">
      <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10.5px] tracking-wider text-zinc-400">DEMO</span>
      <div className="flex items-center gap-2">
        <span className="hidden whitespace-nowrap text-zinc-400 sm:inline">Viewing as:</span>
        <DropdownMenu open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger className="flex h-6 items-center gap-2 rounded-md border border-zinc-700 bg-zinc-800 pr-2 pl-2.5 font-medium text-zinc-50 outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
            {role.label}
            <ChevronDown className="size-3 text-zinc-400" strokeWidth={2.2} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={6} className="w-[236px]">
            <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-[11px] font-medium text-zinc-400">Switch role</DropdownMenuLabel>
            {ROLE_ORDER.map((key, i) => (
              <DropdownMenuItem key={key} onSelect={() => switchTo(key)} className="h-[30px] gap-2 px-2 text-[13px]">
                <span className="grid w-3.5 place-items-center">{key === role.key && <Check className="size-3.5" />}</span>
                <span className="flex-1">{ROLES[key].label}</span>
                <span className="font-mono text-[10.5px] text-zinc-400">⌘{i + 1}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="hidden rounded border border-zinc-700 px-1.5 py-px font-mono text-[10.5px] text-zinc-500 sm:inline">⌘J</span>
      </div>
      <div className="flex-1" />
      <span className="hidden text-zinc-400 md:inline">Seeded tenant · resets on reload</span>
    </div>
  )
}
