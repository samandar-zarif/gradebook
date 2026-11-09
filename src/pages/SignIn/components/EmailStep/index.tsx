import { useState, type FormEvent } from 'react'
import { sendCode } from '@/features/auth'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import type { TEmailStepProps } from './types'

export function EmailStep({ onSent, onPassword }: TEmailStepProps) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const clean = email.trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return setError('Enter your email address')
    setPending(true)
    const res = await sendCode(clean)
    setPending(false)
    // Unknown emails land on the same screen as known ones
    if (res.offline) setError('Connection problem. Check your network and try again.')
    else onSent(clean)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} />
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? 'Sending…' : 'Email me a sign-in code'}
      </Button>
      <button type="button" onClick={onPassword} className="text-zinc-500 hover:text-zinc-900">
        Sign in with a password instead
      </button>
    </form>
  )
}
