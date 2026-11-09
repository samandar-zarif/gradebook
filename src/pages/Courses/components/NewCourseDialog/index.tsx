import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCreateCourse } from '@/features/courses'
import { errorMessage, toAppError } from '@/shared/api'
import { useRole } from '@/shared/auth'
import { courseSheetPath } from '@/shared/constants'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { newCourseSchema, type TNewCourseForm } from '../../schemas'
import { WEEKDAY_PRESETS } from './constants'
import type { TNewCourseDialogProps } from './types'
import { countLessons } from './utils'

export function NewCourseDialog({ open, onOpenChange }: TNewCourseDialogProps) {
  const { role } = useRole()
  const navigate = useNavigate()
  const create = useCreateCourse()
  const form = useForm<TNewCourseForm>({
    resolver: zodResolver(newCourseSchema),
    defaultValues: { name: '', startsOn: '', endsOn: '', weekdays: 'mwf' },
  })
  const { errors } = form.formState
  const [startsOn, endsOn, weekdays] = useWatch({ control: form.control, name: ['startsOn', 'endsOn', 'weekdays'] })
  const lessons = countLessons(startsOn, endsOn, WEEKDAY_PRESETS[weekdays].days)

  const onSubmit = form.handleSubmit((v) =>
    create.mutate(
      { tenantId: role.tenantId!, name: v.name, startsOn: v.startsOn, endsOn: v.endsOn, weekdays: WEEKDAY_PRESETS[v.weekdays].days },
      {
        onSuccess: (id) => {
          onOpenChange(false)
          form.reset()
          navigate(courseSheetPath(id))
        },
        onError: (err) =>
          toAppError(err).code === 'conflict'
            ? form.setError('name', { message: 'Your school already has a course with this name' })
            : form.setError('root', { message: errorMessage(err) }),
      },
    ),
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="text-[13px] sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>New course</DialogTitle>
          <DialogDescription>Lessons are created once from the weekdays. Delete one to skip a holiday.</DialogDescription>
        </DialogHeader>
        <form id="new-course" onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="course-name">Name</Label>
            <Input id="course-name" autoFocus placeholder="Frontend Cohort 8" aria-invalid={!!errors.name} {...form.register('name')} />
            {errors.name && <span className="text-xs text-red-600">{errors.name.message}</span>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="course-start">Starts</Label>
              <Input id="course-start" type="date" aria-invalid={!!errors.startsOn} {...form.register('startsOn')} />
              {errors.startsOn && <span className="text-xs text-red-600">{errors.startsOn.message}</span>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="course-end">Ends</Label>
              <Input id="course-end" type="date" aria-invalid={!!errors.endsOn} {...form.register('endsOn')} />
              {errors.endsOn && <span className="text-xs text-red-600">{errors.endsOn.message}</span>}
            </div>
          </div>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">Lessons on</legend>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(WEEKDAY_PRESETS) as TNewCourseForm['weekdays'][]).map((key) => (
                <label
                  key={key}
                  className={cn(
                    'flex h-8 cursor-pointer items-center justify-center rounded-md border text-zinc-700 has-focus-visible:ring-2',
                    weekdays === key && 'border-zinc-900 bg-zinc-50 font-medium text-zinc-900',
                  )}
                >
                  <input type="radio" value={key} className="sr-only" {...form.register('weekdays')} />
                  {WEEKDAY_PRESETS[key].label}
                </label>
              ))}
            </div>
            <span className="text-xs text-zinc-500">
              {weekdays === 'none' ? 'The sheet starts empty; add lessons one by one.' : `Creates ${lessons} lesson${lessons === 1 ? '' : 's'}.`}
            </span>
          </fieldset>
          {errors.root && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-700">{errors.root.message}</div>}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="new-course" disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create course'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
