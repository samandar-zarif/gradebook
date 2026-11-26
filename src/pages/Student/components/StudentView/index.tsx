import { useState } from 'react'
import { ChevronDown, LogOut } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { useAuth, useRole } from '@/shared/auth'
import { cn } from '@/shared/lib/cn'
import { gradeKey } from '@/shared/utils'
import { lessonsOf } from '@/features/grading'
import { greeting } from '../../utils'
import { EmptyMonth } from '../EmptyMonth'
import { PeriodView } from '../PeriodView'
import type { TStudentViewProps } from './types'

export function StudentView({ sheet, bands, studentId, courses, onCourse }: TStudentViewProps) {
  const { role } = useRole()
  const { signOut } = useAuth()
  const firstName = role.user.name.split(' ')[0]
  const [periodId, setPeriodId] = useState(() => (sheet.periods.find((p) => p.status === 'open') ?? sheet.periods[0]).id)
  const period = sheet.periods.find((p) => p.id === periodId)!
  const lessons = lessonsOf(sheet, period)
  const grade = (lessonId: string) => sheet.grades.get(gradeKey(studentId, lessonId)) ?? null
  const hasGrades = lessons.some((l) => grade(l.id) != null)

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col pb-10 text-sm">
      <div className="flex flex-col gap-3.5 px-5 pt-5">
        <div className="flex items-center gap-2.5">
          <div className="flex-1">
            <div className="text-[12.5px] text-zinc-500">{role.tenantName}</div>
            <div className="text-[22px] font-semibold tracking-[-0.02em]">
              {greeting()}, {firstName}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Account"
              className="grid size-10 place-items-center rounded-full bg-zinc-200 text-[13px] font-semibold text-zinc-700"
            >
              {role.user.initials}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={signOut}>
                <LogOut />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger disabled={courses.length < 2} className="flex h-11 items-center gap-2.5 rounded-[10px] border bg-white px-3.5 text-left">
            <span className="size-2 rounded-[2px]" style={{ background: sheet.course.color }} />
            <span className="flex-1 font-medium">{sheet.course.name}</span>
            {courses.length > 1 && <ChevronDown className="size-3.5 text-zinc-500" strokeWidth={2.2} />}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width)">
            {courses.map((c) => (
              <DropdownMenuItem key={c.id} onSelect={() => onCourse(c.id)}>
                {c.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <div role="tablist" className="grid h-11 auto-cols-fr grid-flow-col rounded-[10px] bg-[#f1f1f3] p-[3px]">
          {sheet.periods.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={p.id === periodId}
              onClick={() => setPeriodId(p.id)}
              className={cn('rounded-lg text-zinc-500', p.id === periodId && 'bg-white font-semibold text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,.08)]')}
            >
              {p.month}
            </button>
          ))}
        </div>
      </div>

      {hasGrades ? (
        <PeriodView sheet={sheet} bands={bands} period={period} studentId={studentId} grade={grade} />
      ) : (
        <EmptyMonth
          period={period}
          fallback={sheet.periods.find((p) => p.status === 'open')}
          onFallback={(id) => setPeriodId(id)}
        />
      )}
    </div>
  )
}
