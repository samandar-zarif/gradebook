import { useNavigate } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { courseThresholdsPath } from '@/shared/constants'
import type { TCourse } from '@/shared/types'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'

export function ThresholdsHeader({ course, courses }: { course: TCourse; courses: TCourse[] }) {
  const navigate = useNavigate()
  return (
    <div className="flex h-[52px] shrink-0 items-center gap-3 border-b border-line px-6 text-zinc-500">
      <DropdownMenu>
        <DropdownMenuTrigger className="-ml-2 flex h-7 items-center gap-2 rounded-md border px-2 font-medium text-zinc-900 outline-none hover:bg-zinc-50">
          <span className="size-2 rounded-[2px]" style={{ background: course.color }} />
          {course.name}
          <ChevronDown className="size-3 text-zinc-500" strokeWidth={2.2} />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-72">
          {courses.map((c) => (
            <DropdownMenuItem key={c.id} onSelect={() => navigate(courseThresholdsPath(c.id))} className="gap-2.5">
              <span className="size-2 rounded-[2px]" style={{ background: c.color }} />
              {c.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="text-zinc-300">/</span>
      <span className="font-medium text-zinc-900">Thresholds</span>
    </div>
  )
}
