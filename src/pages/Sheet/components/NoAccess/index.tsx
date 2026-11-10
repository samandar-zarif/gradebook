import { Lock } from 'lucide-react'

/** The sheet page without view_sheet: stays on the page and says so; updates by itself when access is back. */
export function NoAccess() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-zinc-100 text-zinc-500">
        <Lock className="size-5" strokeWidth={2.2} />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">You don't have access to this sheet</h1>
      <p className="max-w-md text-sm text-zinc-500">
        Your head teacher turned off sheet access for your role. This page updates by itself when access is back.
      </p>
    </div>
  )
}
