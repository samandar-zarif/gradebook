import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { SIZES } from '../../constants'
import { useSaveApplication } from '../../hooks'
import { applicationSchema, type TApplicationForm, type TApplicationValues } from '../../schemas'
import type { TApplicationFormProps } from './types'
import { toFormValues } from './utils'

export function ApplicationForm({ application: a }: TApplicationFormProps) {
  const save = useSaveApplication()
  const form = useForm<TApplicationForm, unknown, TApplicationValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: toFormValues(a),
  })
  const { errors } = form.formState
  const size = useWatch({ control: form.control, name: 'size' })
  const field = (id: keyof TApplicationForm) => errors[id] && <span className="text-xs text-red-600">{errors[id].message}</span>

  return (
    <form onSubmit={form.handleSubmit((v) => save.mutate({ ...v, id: a?.id }))} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="school">School name</Label>
        <Input id="school" autoFocus aria-invalid={!!errors.schoolName} {...form.register('schoolName')} />
        {field('schoolName')}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="website">Website or social page</Label>
        <Input id="website" placeholder="yourschool.com" aria-invalid={!!errors.website} {...form.register('website')} />
        {field('website')}
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Approximate students</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {SIZES.map((s) => (
            <label
              key={s.value}
              className={cn(
                'flex h-8 cursor-pointer items-center justify-center rounded-md border text-zinc-700 has-focus-visible:ring-2',
                size === s.value && 'border-zinc-900 bg-zinc-50 font-medium text-zinc-900',
              )}
            >
              <input type="radio" value={s.value} className="sr-only" {...form.register('size')} />
              {s.label}
            </label>
          ))}
        </div>
        {field('size')}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="courses">Courses you teach</Label>
        <Textarea id="courses" rows={3} placeholder="Frontend bootcamp, JavaScript basics…" aria-invalid={!!errors.courses} {...form.register('courses')} />
        {field('courses')}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">
          Anything else <span className="font-normal text-zinc-400">(optional)</span>
        </Label>
        <Textarea id="notes" rows={2} aria-invalid={!!errors.notes} {...form.register('notes')} />
        {field('notes')}
      </div>
      <Button type="submit" disabled={save.isPending}>
        {save.isPending ? 'Sending…' : a ? 'Resubmit application' : 'Submit application'}
      </Button>
    </form>
  )
}
