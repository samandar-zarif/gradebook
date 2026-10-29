export type TSaveBarProps = {
  changeCount: number
  summary: string
  saved: boolean
  pending: boolean
  onDiscard: () => void
  onSave: () => void
}
