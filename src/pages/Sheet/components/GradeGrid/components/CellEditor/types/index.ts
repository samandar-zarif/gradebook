import type { TBox, TEditing, TPos } from '../../../types'

export type TCellEditorProps = {
  editing: TEditing
  box: TBox
  onDraft: (draft: string) => void
  onCommit: (move?: TPos) => void
  onCancel: () => void
}
