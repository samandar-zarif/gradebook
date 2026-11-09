import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthCard, CodeForm, sendCode } from '@/features/auth'
import { PATHS } from '@/shared/constants'
import { EmailStep, PasswordStep } from './components'

/** CONTEXT (sign in): one form, no account creation; email → one email with a link and a code → in. */
export default function SignIn() {
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email')
  const [email, setEmail] = useState('')

  return (
    <AuthCard
      title={step === 'code' ? 'Check your inbox' : 'Sign in'}
      subtitle={
        step === 'code' ? (
          <>
            If <b className="font-medium text-zinc-900">{email}</b> is registered, we've sent a sign-in code. Didn't get it? Check the
            spelling or ask your teacher.
          </>
        ) : undefined
      }
      footer={
        <>
          Running a school? <Link to={PATHS.start} className="font-medium text-zinc-900 underline underline-offset-3">Start a school</Link>
        </>
      }
    >
      {step === 'email' && (
        <EmailStep
          onSent={(e) => {
            setEmail(e)
            setStep('code')
          }}
          onPassword={() => setStep('password')}
        />
      )}
      {step === 'code' && <CodeForm email={email} onResend={() => sendCode(email)} onBack={() => setStep('email')} />}
      {step === 'password' && <PasswordStep onCode={() => setStep('email')} />}
    </AuthCard>
  )
}
