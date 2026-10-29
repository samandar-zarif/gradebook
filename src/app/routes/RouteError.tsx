import { Link } from 'react-router-dom'
import { paths } from '@/shared/constants'

/** Error boundary for every route (React Router's errorElement). */
export function RouteError() {
  return (
    <div className="grid h-full place-items-center p-8 text-[13px]">
      <div className="flex max-w-sm flex-col items-center gap-2 text-center">
        <div className="text-base font-semibold">Something went wrong</div>
        <div className="text-pretty text-zinc-500">This page hit an unexpected error. Reload, or go back to the start.</div>
        <Link to={paths.home} reloadDocument className="mt-1 font-medium underline underline-offset-3">
          Go to start
        </Link>
      </div>
    </div>
  )
}
