import { Navigate } from 'react-router-dom'
import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { AuthCard } from '@/features/auth'
import { useAuth } from '@/shared/auth'
import { PATHS } from '@/shared/constants'
import { ApplicationForm, ApplicationStatus, SignUpFlow } from './components'

/** CONTEXT (school application): sign up with a code → the form → "under review" until a platform admin decides. */
export default function StartSchool() {
  const { session, me, meFailed, signOut } = useAuth()
  const qc = useQueryClient()
  const checking = useIsFetching({ queryKey: ['me'] }) > 0

  if (session === null) return <SignUpFlow />
  if (!me) {
    return (
      <div className="grid h-full place-items-center text-zinc-400">
        {meFailed ? "We couldn't load your account. Check your connection and reload the page." : 'Loading…'}
      </div>
    )
  }
  if (me.isAdmin || me.member) return <Navigate to={PATHS.home} replace />

  const a = me.application
  const footer = (
    <button onClick={signOut} className="font-medium text-zinc-900 underline underline-offset-3">
      Sign out
    </button>
  )
  if (a?.status === 'pending') {
    return (
      <AuthCard title="Your application is under review" footer={footer}>
        <ApplicationStatus application={a} checking={checking} onCheck={() => qc.invalidateQueries({ queryKey: ['me'] })} />
      </AuthCard>
    )
  }
  const subtitle = a ? (
    <>
      <span className="font-medium text-zinc-900">Reason:</span> {a.rejection_reason} Edit it below and resubmit.
    </>
  ) : (
    `Applying as ${me.email}. A platform admin reviews every school.`
  )
  return (
    <AuthCard title={a ? 'Your application was not approved' : 'Tell us about your school'} subtitle={subtitle} footer={footer}>
      <ApplicationForm key={a?.id ?? 'new'} application={a} />
    </AuthCard>
  )
}
