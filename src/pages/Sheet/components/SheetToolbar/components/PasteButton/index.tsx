import { ClipboardPaste } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'
import type { TPasteButtonProps } from './types'

export function PasteButton({ onPaste }: TPasteButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={async () => {
            try {
              onPaste(await navigator.clipboard.readText())
            } catch {
              /* clipboard permission denied: Ctrl+V on the grid still works */
            }
          }}
          className="flex h-7 shrink-0 items-center gap-1.5 rounded-md border bg-zinc-100 px-2.5 hover:bg-zinc-200"
        >
          <ClipboardPaste className="size-[13px]" />
          Paste
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="end" className="flex items-center gap-2 bg-zinc-900 text-xs">
        Paste from Excel <span className="kbd border-zinc-700 text-zinc-300">Ctrl+V</span>
      </TooltipContent>
    </Tooltip>
  )
}
