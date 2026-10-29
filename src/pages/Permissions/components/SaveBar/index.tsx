import { Button } from '@/shared/ui/button'

type TProps = {
  changeCount: number
  summary: string
  saved: boolean
  pending: boolean
  onDiscard: () => void
  onSave: () => void
}

export function SaveBar({ changeCount, summary, saved, pending, onDiscard, onSave }: TProps) {
  return (
    <div className="flex h-[52px] shrink-0 items-center gap-3 border-t bg-white pr-5 pl-7 shadow-[0_-6px_16px_-10px_rgba(0,0,0,.15)]">
      {changeCount ? (
        <>
          <span className="flex items-center gap-2 font-semibold whitespace-nowrap">
            <span className="size-2 rounded-full bg-amber-500" />
            {changeCount} change{changeCount === 1 ? '' : 's'}
          </span>
          <span className="truncate text-zinc-500">{summary}</span>
        </>
      ) : (
        <span className="text-zinc-500">{saved ? 'Saved' : 'No unsaved changes'}</span>
      )}
      <div className="flex-1" />
      <Button variant="ghost" className="h-[30px] rounded-md px-3 text-[13px]" disabled={!changeCount} onClick={onDiscard}>
        Discard
      </Button>
      <Button className="h-[30px] gap-2 rounded-md px-3 text-[13px]" disabled={!changeCount || pending} onClick={onSave}>
        {pending ? 'Saving…' : 'Save'}
        <span className="kbd border-[#7c64f7] text-[#ddd5ff]">⌘S</span>
      </Button>
    </div>
  )
}
