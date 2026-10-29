import { HEAD_H, NAME_W, ROW_H } from '../constants'
import type { TBox, TRange, TSel } from '../types'

export const rangeOf = ({ anchor: a, focus: f }: TSel): TRange => ({
  r0: Math.min(a.r, f.r),
  r1: Math.max(a.r, f.r),
  c0: Math.min(a.c, f.c),
  c1: Math.max(a.c, f.c),
})

/** Pixel box of a cell range, in content coordinates. */
export const boxOf = (colWidth: number, r: number, c: number, r1 = r, c1 = c): TBox => ({
  top: HEAD_H + r * ROW_H,
  left: NAME_W + c * colWidth,
  width: (c1 - c + 1) * colWidth,
  height: (r1 - r + 1) * ROW_H,
})
