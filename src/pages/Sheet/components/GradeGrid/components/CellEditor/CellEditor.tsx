import type { TBox, TEditing, TPos } from '../../types'

type TProps = {
  editing: TEditing
  box: TBox
  onDraft: (draft: string) => void
  onCommit: (move?: TPos) => void
  onCancel: () => void
}

/** In-place score input. Enter/Tab commit and move (Shift reverses); Escape cancels. */
export function CellEditor({ editing, box, onDraft, onCommit, onCancel }: TProps) {
  return (
    <input
      autoFocus
      inputMode="numeric"
      className="absolute z-[8] bg-white px-2 text-right text-[13px] tabular-nums shadow-[inset_0_0_0_2px_#2563eb,0_4px_12px_-4px_rgba(37,99,235,.35)] outline-none"
      style={box}
      value={editing.draft}
      onChange={(e) => onDraft(e.target.value)}
      onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
      onBlur={() => onCommit()}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter') {
          e.preventDefault()
          onCommit({ r: editing.r + (e.shiftKey ? -1 : 1), c: editing.c })
        } else if (e.key === 'Tab') {
          e.preventDefault()
          onCommit({ r: editing.r, c: editing.c + (e.shiftKey ? -1 : 1) })
        } else if (e.key === 'Escape') {
          onCancel()
        }
      }}
    />
  )
}
