import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, Lock } from 'lucide-react'
import { courseSheetPath, paths } from '@/shared/constants'
import type { TCourse, TSheetData } from '@/shared/types'
import { Button } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { PRESENCE } from '../../constants'

type TProps = {
  sheet: TSheetData
  courses: TCourse[]
  isOpen: boolean
  canClose: boolean
  onExport: () => void
  onCloseMonth: () => void
}

export function SheetHeader({ sheet, courses, isOpen, canClose, onExport, onCloseMonth }: TProps) {
  const navigate = useNavigate()
  return (
    <div className="flex h-14 shrink-0 items-center gap-3.5 border-b border-line pr-4 pl-5">
      <div className="flex min-w-0 flex-col gap-px">
        <div className="text-[11.5px] text-zinc-500">
          <Link to={paths.courses} className="hover:text-zinc-900">
            Courses
          </Link>{' '}
          / Sheet
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger className="-ml-1.5 flex items-center gap-1.5 truncate rounded-md px-1.5 py-px text-base font-semibold tracking-[-0.01em] outline-none hover:bg-zinc-100">
            {sheet.course.name}
            <ChevronDown className="size-3.5 text-zinc-500" strokeWidth={2.2} />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-72">
            {courses.map((c) => (
              <DropdownMenuItem key={c.id} onSelect={() => navigate(courseSheetPath(c.id))} className="gap-2.5">
                <span className="size-2 rounded-[2px]" style={{ background: c.color }} />
                <span className="flex-1 truncate">{c.name}</span>
                <span className="text-xs text-zinc-400">{c.studentCount}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <span className="hidden pt-3.5 text-xs text-zinc-500 lg:inline">
        {sheet.students.length} students · {sheet.lessons.length} lessons
      </span>
      <div className="flex-1" />
      {isOpen && (
        <div className="hidden items-center gap-2 sm:flex">
          <div className="flex gap-1">
            {PRESENCE.map((p) => (
              <span
                key={p.initials}
                title={p.name}
                className="grid size-[26px] place-items-center rounded-full bg-[#eff6ff] text-[10px] font-semibold text-[#1d4ed8] shadow-[0_0_0_2px_#fff,0_0_0_3.5px_#2563eb]"
              >
                {p.initials}
              </span>
            ))}
          </div>
          <span className="ml-1 text-xs text-[#1d4ed8]">{PRESENCE.length} editing</span>
          <div className="h-5 w-px bg-zinc-200" />
        </div>
      )}
      <Button variant="outline" className="h-[30px] rounded-md px-3 text-[13px]" onClick={onExport}>
        Export
      </Button>
      {canClose && (
        <Button className="h-[30px] rounded-md px-3 text-[13px]" onClick={onCloseMonth}>
          <Lock className="size-[13px]" strokeWidth={2.2} />
          Close month
        </Button>
      )}
    </div>
  )
}
