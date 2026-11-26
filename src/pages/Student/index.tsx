import { useState } from 'react'
import { useBands, useSheet } from '@/features/grading'
import { useAuth, useRole } from '@/shared/auth'
import { StudentView } from './components'
import { useMyCourses } from './hooks'

export default function Student() {
  const { role } = useRole()
  const { signOut } = useAuth()
  const courses = useMyCourses()
  const [picked, setPicked] = useState<string>()
  const courseId = picked ?? courses.data?.[0]?.id
  const sheet = useSheet(courseId)
  const bands = useBands(courseId)

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex-1 overflow-auto">
        {courses.data?.length === 0 ? (
          <div className="p-8 text-center text-zinc-500">
            You're not in any course yet. Your teacher will add you.{' '}
            <button onClick={signOut} className="font-medium text-zinc-900 underline underline-offset-3">
              Sign out
            </button>
          </div>
        ) : sheet.data && bands.data ? (
          <StudentView
            key={courseId}
            sheet={sheet.data}
            bands={bands.data}
            studentId={role.memberId!}
            courses={courses.data ?? []}
            onCourse={setPicked}
          />
        ) : (
          <div className="p-8 text-center text-zinc-400">Loading…</div>
        )}
      </div>
    </div>
  )
}
