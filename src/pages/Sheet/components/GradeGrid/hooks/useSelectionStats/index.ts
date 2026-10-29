import { useEffect } from 'react'
import type { TRange, TSelectionStats } from '../../types'

/** Count, sum and average of the selected cells, reported for the status bar. */
export function useSelectionStats(
  range: TRange,
  valueAt: (r: number, c: number) => number | null,
  rowCount: number,
  colCount: number,
  onStats: (stats: TSelectionStats) => void,
) {
  useEffect(() => {
    if (!rowCount || !colCount) return onStats({ count: 0, filled: 0, sum: 0, avg: null })
    let count = 0
    let filled = 0
    let sum = 0
    for (let r = range.r0; r <= range.r1; r++)
      for (let c = range.c0; c <= range.c1; c++) {
        count++
        const v = valueAt(r, c)
        if (v != null) {
          filled++
          sum += v
        }
      }
    onStats({ count, filled, sum, avg: filled ? sum / filled : null })
  }, [range.r0, range.r1, range.c0, range.c1, valueAt, rowCount, colCount, onStats])
}
