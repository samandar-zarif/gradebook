export type TProps = {
  changeCount: number
  summary: string
  saved: boolean
  pending: boolean
  onDiscard: () => void
  onSave: () => void
}
