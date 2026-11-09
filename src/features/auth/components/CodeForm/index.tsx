import { useState, type FormEvent } from 'react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { verifyCode } from '../../api'
import type { TCodeFormProps } from './types'

/** The 6-digit code from the email. On success the session changes and the guards move on. */
export function CodeForm({ email, onResend, onBack }: TCodeFormProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  const [resent, setResent] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setPending(true)
    const res = await verifyCode(email, code)
    setPending(false)
    if (!res.ok) setError(res.offline ? 'Connection problem. Check your network and try again.' : "That code didn't work. Check it, or send a new one.")
  }

  const resend = async () => {
    const res = await onResend()
    setResent(!res.offline)
    setError(res.offline ? 'Connection problem. Check your network and try again.' : undefined)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="code">6-digit code</Label>
        <Input
          id="code"
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          className="font-mono tracking-[0.3em]"
          aria-invalid={!!error}
        />
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
      <Button type="submit" disabled={code.length !== 6 || pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </Button>
      <div className="flex justify-between text-zinc-500">
        <button type="button" onClick={onBack} className="hover:text-zinc-900">
          Use another email
        </button>
        <button type="button" onClick={resend} className="hover:text-zinc-900">
          {resent ? 'Sent again' : 'Send a new code'}
        </button>
      </div>
    </form>
  )
}
