import { useLayoutEffect, useMemo, type RefObject } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { HEAD_H, NAME_W, OUTCOME_W, ROW_H, TOTAL_W } from '../../constants'

/** Row and column virtualizers, plus the spacer widths around the rendered columns. */
export function useGridVirtual(scrollRef: RefObject<HTMLDivElement | null>, rowCount: number, colCount: number, colWidth: number, initialCol: number) {
  const rowV = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_H,
    paddingStart: HEAD_H,
    scrollPaddingStart: HEAD_H,
    overscan: 10,
  })
  const colV = useVirtualizer({
    horizontal: true,
    count: colCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => colWidth,
    paddingStart: NAME_W,
    paddingEnd: TOTAL_W + OUTCOME_W,
    scrollPaddingStart: NAME_W,
    scrollPaddingEnd: TOTAL_W + OUTCOME_W,
    overscan: 4,
  })

  // Open the sheet scrolled to the current period (a few closed lessons stay visible for context).
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = Math.max(0, (initialCol - 4) * colWidth)
  }, [scrollRef, initialCol, colWidth])

  const vColItems = colV.getVirtualItems()
  const vColKey = vColItems.map((v) => v.index).join(',')
  const vCols = useMemo(() => (vColKey ? vColKey.split(',').map(Number) : []), [vColKey])
  const lessonsW = colCount * colWidth
  const leftPad = vColItems.length ? vColItems[0].start - NAME_W : 0
  const rightPad = vColItems.length ? NAME_W + lessonsW - vColItems[vColItems.length - 1].end : lessonsW

  return { rowV, colV, vRows: rowV.getVirtualItems(), vColItems, vCols, leftPad, rightPad }
}
