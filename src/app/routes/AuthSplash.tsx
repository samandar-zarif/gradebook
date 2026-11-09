import { useAuth } from '@/shared/auth'

/** While the session and the signed-in person load: a quiet page. If loading them failed: say so, with a way out. */
export function AuthSplash() {
  const { meFailed, signOut } = useAuth()
  if (!meFailed) return <div className="grid h-full place-items-center text-[13px] text-zinc-400">Loading…</div>
  return (
    <div className="grid h-full place-items-center px-4 text-[13px]">
      <div className="flex max-w-sm flex-col items-center gap-3 text-center">
        <div className="text-zinc-700">We couldn't load your account. Check your connection and reload the page.</div>
        <button onClick={signOut} className="font-medium underline underline-offset-3">
          Sign out
        </button>
      </div>
    </div>
  )
}
