import { Button } from '@/shared/ui/button'

type TProps = {
  problemCount: number
  pending: boolean
  dirty: boolean
  saved: boolean
  onDiscard: () => void
}

export function BandsFormFooter({ problemCount, pending, dirty, saved, onDiscard }: TProps) {
  const status = problemCount
    ? `Fix ${problemCount} problem${problemCount === 1 ? '' : 's'} to save`
    : pending
      ? 'Saving…'
      : dirty
        ? 'Unsaved changes'
        : saved
          ? 'Saved'
          : ''
  return (
    <div className="flex items-center justify-end gap-2.5 px-5 pt-3.5 pb-4">
      <span className="mr-auto text-zinc-500">{status}</span>
      <Button type="button" variant="ghost" className="h-[30px] rounded-md px-3 text-[13px]" disabled={!dirty} onClick={onDiscard}>
        Discard
      </Button>
      <Button
        type="submit"
        className="h-[30px] gap-2 rounded-md px-3 text-[13px] disabled:opacity-40"
        disabled={!!problemCount || !dirty || pending}
      >
        Save bands <span className="kbd border-brand-400">⌘S</span>
      </Button>
    </div>
  )
}
