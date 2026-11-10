import { useRef } from 'react'
import type { TCellEditorProps } from './types'

/** In-place score input. Enter/Tab commit and move (Shift reverses); Escape cancels; leaving it commits. */
export function CellEditor({ editing, box, onDraft, onCommit, onCancel }: TCellEditorProps) {
  // Enter, Tab and Escape move focus back to the grid, which blurs this input before React has
  // closed the editor: without this, the blur would save a second time (or save after Escape)
  const handled = useRef(false)
  const finish = (action: () => void) => {
    handled.current = true
    action()
  }
  return (
    <input
      autoFocus
      inputMode="numeric"
      className="absolute z-[8] bg-white px-2 text-right text-[13px] tabular-nums shadow-[inset_0_0_0_2px_#2563eb,0_4px_12px_-4px_rgba(37,99,235,.35)] outline-none"
      style={box}
      value={editing.draft}
      onChange={(e) => onDraft(e.target.value)}
      onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
      onBlur={() => !handled.current && onCommit()}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter') {
          e.preventDefault()
          finish(() => onCommit({ r: editing.r + (e.shiftKey ? -1 : 1), c: editing.c }))
        } else if (e.key === 'Tab') {
          e.preventDefault()
          finish(() => onCommit({ r: editing.r, c: editing.c + (e.shiftKey ? -1 : 1) }))
        } else if (e.key === 'Escape') {
          finish(onCancel)
        }
      }}
    />
  )
}
