import { Button } from '@/shared/ui/button'
import type { TSaveFailureToastProps } from './types'

/** Local error UI for grade saves (useSaveGrades is `silent`, so no global toast). */
export function SaveFailureToast({ failure, onRetry, onDismiss }: TSaveFailureToastProps) {
  return (
    <div className="fixed right-4 bottom-11 z-30 flex w-[340px] items-start gap-2.5 rounded-lg border border-[#fecaca] bg-white px-3 py-2.5 text-[13px] shadow-[0_12px_30px_-10px_rgba(24,24,27,.3)]">
      <span className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-red-600 text-[11px] font-bold text-white">!</span>
      <div className="flex flex-1 flex-col gap-0.5">
        <div className="font-semibold">{failure.canRetry ? `${failure.title} - Retry` : failure.title}</div>
        <div className="text-xs text-zinc-500">{failure.detail}</div>
      </div>
      <div className="flex flex-col gap-1">
        {failure.canRetry && (
          <Button variant="outline" className="h-[26px] rounded-md px-2.5 text-xs" onClick={onRetry}>
            Retry
          </Button>
        )}
        <button className="text-[11px] text-zinc-400 hover:text-zinc-700" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  )
}
