import type { TThresholdBand } from '@/shared/types'

export const SCALE = 101 // integer scores 0…100
export const pct = (v: number) => `${(v / SCALE) * 100}%`
const valid = (b: TThresholdBand) => Number.isFinite(b.min) && Number.isFinite(b.max) && b.min <= b.max

type TRun = { from: number; to: number; owners: number[] }

/** Split 0–100 into runs of scores covered by the same set of bands. */
export function runsOf(bands: TThresholdBand[]): TRun[] {
  const owners: number[][] = Array.from({ length: SCALE }, () => [])
  bands.forEach((b, i) => {
    if (!valid(b)) return
    for (let s = Math.max(0, b.min); s <= Math.min(100, b.max); s++) owners[s].push(i)
  })
  const runs: TRun[] = []
  owners.forEach((o, s) => {
    const last = runs[runs.length - 1]
    if (last && last.owners.join() === o.join()) last.to = s
    else runs.push({ from: s, to: s, owners: o })
  })
  return runs
}

export type TEdge = { at: number; lower?: number; upper?: number }

/** Draggable boundaries. Adjacent bands share one handle; a lone edge means a gap or overlap. */
export function edgesOf(bands: TThresholdBand[]): TEdge[] {
  const map = new Map<number, TEdge>()
  const get = (at: number) => map.get(at) ?? (map.set(at, { at }), map.get(at)!)
  bands.forEach((b, i) => {
    if (!valid(b)) return
    if (b.min > 0) get(b.min).upper = i
    if (b.max < 100) get(b.max + 1).lower = i
  })
  return [...map.values()].sort((a, b) => a.at - b.at)
}
