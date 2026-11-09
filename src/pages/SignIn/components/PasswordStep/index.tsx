import { useState, type FormEvent } from 'react'
import { signInWithPassword } from '@/features/auth'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import type { TPasswordStepProps } from './types'

/** The optional password (CONTEXT: set from the profile after the first sign-in). */
export function PasswordStep({ onCode }: TPasswordStepProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setPending(true)
    const res = await signInWithPassword(email.trim().toLowerCase(), password)
    setPending(false)
    // One message for both mistakes: it never tells which emails have accounts
    if (!res.ok) setError(res.offline ? 'Connection problem. Check your network and try again.' : 'That email and password don’t match.')
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} />
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
      <Button type="submit" disabled={!email || !password || pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </Button>
      <button type="button" onClick={onCode} className="text-zinc-500 hover:text-zinc-900">
        Email me a code instead
      </button>
    </form>
  )
}
