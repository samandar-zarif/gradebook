import type { TBox, TPasted } from '../../../types'

export type TPasteBadgeProps = { pasted: TPasted; box: TBox; colWidth: number; onUndo: () => void }
