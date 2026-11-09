import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { sendCode } from '@/features/auth'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { signUpSchema, type TSignUpForm } from '../../schemas'
import type { TSignUpStepProps } from './types'

/** Applicant name and email come from sign-up, not the application form (CONTEXT). */
export function SignUpStep({ onSent }: TSignUpStepProps) {
  const [offline, setOffline] = useState(false)
  const form = useForm<TSignUpForm>({ resolver: zodResolver(signUpSchema), defaultValues: { firstName: '', lastName: '', email: '' } })
  const { errors, isSubmitting } = form.formState

  const submit = form.handleSubmit(async ({ email, firstName, lastName }) => {
    const res = await sendCode(email, { firstName, lastName })
    setOffline(res.offline)
    if (!res.offline) onSent(email, { firstName, lastName })
  })

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="first">First name</Label>
          <Input id="first" autoFocus autoComplete="given-name" aria-invalid={!!errors.firstName} {...form.register('firstName')} />
          {errors.firstName && <span className="text-xs text-red-600">{errors.firstName.message}</span>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="last">Last name</Label>
          <Input id="last" autoComplete="family-name" aria-invalid={!!errors.lastName} {...form.register('lastName')} />
          {errors.lastName && <span className="text-xs text-red-600">{errors.lastName.message}</span>}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Work email</Label>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register('email')} />
        {errors.email && <span className="text-xs text-red-600">{errors.email.message}</span>}
        <span className="text-xs text-zinc-500">A school address helps us approve you faster.</span>
      </div>
      {offline && <span className="text-xs text-red-600">Connection problem. Check your network and try again.</span>}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Sending…' : 'Email me a code'}
      </Button>
    </form>
  )
}
