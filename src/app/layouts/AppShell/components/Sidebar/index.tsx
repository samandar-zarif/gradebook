import { NavLink, useParams } from 'react-router-dom'
import {
  BookOpen,
  Building2,
  ChevronsUpDown,
  CreditCard,
  History,
  Shield,
  SlidersHorizontal,
  Table2,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useCourses } from '@/features/courses'
import { useRole, type TNavKey } from '@/shared/auth'
import { courseSheetPath, courseThresholdsPath, paths } from '@/shared/constants'
import { cn } from '@/shared/lib/cn'

const NAV: Record<TNavKey, { label: string; icon: LucideIcon; to: (courseId: string) => string }> = {
  courses: { label: 'Course list', icon: BookOpen, to: () => paths.courses },
  sheet: { label: 'Sheet', icon: Table2, to: courseSheetPath },
  thresholds: { label: 'Thresholds', icon: SlidersHorizontal, to: courseThresholdsPath },
  audit: { label: 'Audit log', icon: History, to: () => paths.audit },
  members: { label: 'Members', icon: Users, to: () => paths.members },
  permissions: { label: 'Permissions', icon: Shield, to: () => paths.permissions },
  billing: { label: 'Billing', icon: CreditCard, to: () => paths.billing },
  tenants: { label: 'Tenants', icon: Building2, to: () => paths.tenants },
  plans: { label: 'Plans', icon: CreditCard, to: () => paths.plans },
}

const itemClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-[30px] items-center gap-2.5 rounded-md px-2 font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
    isActive && 'bg-[#ececef] font-semibold text-zinc-900 hover:bg-[#ececef]',
  )

export function Sidebar() {
  const { role } = useRole()
  const { courseId } = useParams()
  const { data: courses = [] } = useCourses(role.assignedCourses)
  const isAdmin = role.key === 'admin'
  const currentCourse = courseId ?? courses[0]?.id ?? 'c7'

  return (
    <aside className="hidden w-[232px] shrink-0 flex-col border-r bg-surface text-[13px] md:flex">
      <div className="flex h-[52px] shrink-0 items-center gap-2.5 border-b border-line px-3.5">
        <div className="grid size-6 place-items-center rounded-md bg-zinc-900 text-xs font-semibold text-white">{isAdmin ? 'G' : 'K'}</div>
        <div className="min-w-0 flex-1 truncate font-semibold">{isAdmin ? 'Gradebook' : 'Kodlab Academy'}</div>
        <span className="rounded border border-[#ddd5ff] bg-brand-100 px-1.5 py-px text-[10.5px] font-semibold text-[#4b2fd9]">
          {isAdmin ? 'Platform' : 'Pro'}
        </span>
      </div>

      <nav className="flex flex-col gap-px px-2 py-2.5">
        {role.nav.map((key) => {
          const { label, icon: Icon, to } = NAV[key]
          return (
            <NavLink key={key} to={to(currentCourse)} end={key === 'courses'} className={itemClass}>
              <Icon className="size-[15px]" strokeWidth={1.8} />
              <span className="flex-1">{label}</span>
            </NavLink>
          )
        })}
      </nav>

      {!isAdmin && (
        <div className="flex flex-col gap-px px-2 pt-2">
          <div className="flex justify-between px-2 pb-1.5 text-[11px] font-medium text-zinc-400">
            <span>{role.assignedCourses ? 'Assigned courses' : 'Courses'}</span>
            <span>{courses.length}</span>
          </div>
          {courses.map((c) => (
            <NavLink
              key={c.id}
              to={courseSheetPath(c.id)}
              className={cn(
                'flex h-[30px] items-center gap-[9px] rounded-md px-2 text-zinc-700 hover:bg-zinc-100',
                c.id === courseId && 'bg-[#ececef] hover:bg-[#ececef]',
              )}
            >
              <span className="size-2 shrink-0 rounded-[2px]" style={{ background: c.color }} />
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
              <span className="text-[11.5px] text-zinc-400">{c.studentCount}</span>
            </NavLink>
          ))}
        </div>
      )}

      <div className="flex-1" />
      <div className="m-2 flex items-center gap-2.5 rounded-lg border border-[#ececef] bg-white p-2">
        <div className="grid size-7 shrink-0 place-items-center rounded-full bg-zinc-200 text-[11px] font-semibold text-zinc-700">
          {role.user.initials}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate font-medium">{role.user.name}</div>
          <div className="text-[11.5px] text-zinc-500">{role.user.subtitle}</div>
        </div>
        <ChevronsUpDown className="size-3.5 text-zinc-400" />
      </div>
    </aside>
  )
}
