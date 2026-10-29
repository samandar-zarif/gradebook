import type { TBox, TPasted } from '../../../types'

export type TProps = { pasted: TPasted; box: TBox; colWidth: number; onUndo: () => void }
