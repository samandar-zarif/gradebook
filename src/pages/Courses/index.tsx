import { useState } from 'react'
import { Breadcrumbs, PageTitle } from '@/shared/components'
import { Lock, Plus } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Link } from 'react-router-dom'
import { courseSheetPath } from '@/shared/constants'
import { useCourses } from '@/features/courses'
import { useScope } from '@/features/permissions'
import { useRole } from '@/shared/auth'
import { NewCourseDialog } from './components'
import { COLS } from './constants'

const Courses = () => {
  const { role } = useRole()
  const [creating, setCreating] = useState(false)
  const { data: courses, isPending } = useCourses()
  const students = courses?.reduce((n, c) => n + c.studentCount, 0) ?? 0
  // Staff who see only their assigned courses (a role with Whole school sees every course)
  const isTa = useScope('view_sheet') === 'assigned_courses'
  const open = courses?.find((c) => c.currentPeriod?.status === 'open')?.currentPeriod
  const periodNote = open ? `${open.label} is open` : 'No open month'

  const subtitle = isTa
    ? `${courses?.length ?? 0} assigned course${courses?.length === 1 ? '' : 's'} · ${periodNote}`
    : `${students} students across ${courses?.length ?? 0} courses · ${periodNote}`

  return (
    <>
      <Breadcrumbs items={[role.tenantName, 'Courses']} />
      <div className="flex flex-col gap-4 overflow-auto px-7 py-6">
        <PageTitle
          title="Courses"
          subtitle={isPending ? ' ' : subtitle}
          actions={
            role.canCreateCourse && (
              <Button className="h-8 rounded-md px-3 text-[13px]" onClick={() => setCreating(true)}>
                <Plus strokeWidth={2.2} className="size-3.5" />
                New course
              </Button>
            )
          }
        />

        <div className="overflow-x-auto rounded-lg border">
          <div className="min-w-[880px] text-[13px]">
            <div className={`grid h-8 items-center ${COLS} border-b bg-surface px-3.5 text-xs font-medium text-zinc-500`}>
              <span>Course</span>
              <span className="text-right">Students</span>
              <span className="text-right">Lessons</span>
              <span className="pl-5">Period</span>
              <span>Team</span>
              <span className="text-right">Avg · this month</span>
              <span className="text-right">Last edit</span>
            </div>
            {isPending &&
              Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex h-8 items-center border-b border-line-soft px-3.5 last:border-b-0">
                  <div className="h-3 w-56 animate-pulse rounded bg-zinc-100" />
                </div>
              ))}
            {courses?.map((c) => (
              <Link
                key={c.id}
                to={courseSheetPath(c.id)}
                className={`grid h-8 items-center ${COLS} border-b border-line-soft px-3.5 last:border-b-0 hover:bg-zinc-50`}
              >
                <span className="flex items-center gap-[9px] font-medium">
                  <span className="size-2 rounded-[2px]" style={{ background: c.color }} />
                  {c.name}
                </span>
                <span className="text-right">{c.studentCount}</span>
                <span className="text-right">{c.lessonCount}</span>
                <span className="flex items-center gap-1.5 pl-5 text-zinc-700">
                  {c.currentPeriod?.status === 'open' ? (
                    <span className="size-1.5 rounded-full bg-green-600" />
                  ) : (
                    <Lock className="size-3 text-zinc-400" strokeWidth={2.2} />
                  )}
                  {c.currentPeriod ? `${c.currentPeriod.month} · ${c.currentPeriod.status === 'open' ? 'Open' : 'Closed'}` : '—'}
                </span>
                <span className="flex">
                  {c.team.map((t) => (
                    <span
                      key={t}
                      className="-mr-1.5 grid size-[22px] place-items-center rounded-full border-2 border-white bg-zinc-200 text-[9.5px] font-semibold text-zinc-700"
                    >
                      {t}
                    </span>
                  ))}
                </span>
                <span className="text-right">{c.avg == null ? '—' : c.avg.toFixed(1)}</span>
                <span className="text-right text-zinc-500">{c.lastEdit}</span>
              </Link>
            ))}
          </div>
        </div>
        {courses?.length === 0 && (
          <div className="py-6 text-center text-zinc-500">{role.canCreateCourse ? 'No courses yet. Create the first one.' : 'No courses assigned to you yet.'}</div>
        )}
        {isTa && <div className="text-xs text-zinc-500">Showing courses you're assigned to. Ask a head teacher for access to others.</div>}
      </div>
      {role.canCreateCourse && <NewCourseDialog open={creating} onOpenChange={setCreating} />}
    </>
  )
}

export default Courses
