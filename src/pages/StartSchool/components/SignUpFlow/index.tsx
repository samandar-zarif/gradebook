import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthCard, CodeForm, sendCode } from '@/features/auth'
import { PATHS } from '@/shared/constants'
import { SignUpStep } from '../SignUpStep'

/** Signed out: name and email → the code → signed in (the page then shows the application form). */
export function SignUpFlow() {
  const [sent, setSent] = useState<{ email: string; firstName: string; lastName: string }>()
  return (
    <AuthCard
      title={sent ? 'Check your inbox' : 'Start a school'}
      subtitle={sent ? `We've sent a code to ${sent.email}.` : 'Create your account first. Then tell us about your school.'}
      footer={
        <>
          Already have an account?{' '}
          <Link to={PATHS.signIn} className="font-medium text-zinc-900 underline underline-offset-3">
            Sign in
          </Link>
        </>
      }
    >
      {sent ? (
        <CodeForm email={sent.email} onResend={() => sendCode(sent.email, sent)} onBack={() => setSent(undefined)} />
      ) : (
        <SignUpStep onSent={(email, name) => setSent({ email, ...name })} />
      )}
    </AuthCard>
  )
}
