import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { BAND_META, formatRange, type BandIssue } from '@/data/scoring'
import type { ThresholdBand } from '@/data/types'
import { cn } from '@/lib/utils'

const SCALE = 101 // integer scores 0…100
const pct = (v: number) => `${(v / SCALE) * 100}%`
const valid = (b: ThresholdBand) => Number.isFinite(b.min) && Number.isFinite(b.max) && b.min <= b.max

type Run = { from: number; to: number; owners: number[] }

/** Split 0–100 into runs of scores covered by the same set of bands. */
function runsOf(bands: ThresholdBand[]): Run[] {
  const owners: number[][] = Array.from({ length: SCALE }, () => [])
  bands.forEach((b, i) => {
    if (!valid(b)) return
    for (let s = Math.max(0, b.min); s <= Math.min(100, b.max); s++) owners[s].push(i)
  })
  const runs: Run[] = []
  owners.forEach((o, s) => {
    const last = runs[runs.length - 1]
    if (last && last.owners.join() === o.join()) last.to = s
    else runs.push({ from: s, to: s, owners: o })
  })
  return runs
}

type Edge = { at: number; lower?: number; upper?: number }

/** Draggable boundaries. Adjacent bands share one handle; a lone edge means a gap or overlap. */
function edgesOf(bands: ThresholdBand[]): Edge[] {
  const map = new Map<number, Edge>()
  const get = (at: number) => map.get(at) ?? (map.set(at, { at }), map.get(at)!)
  bands.forEach((b, i) => {
    if (!valid(b)) return
    if (b.min > 0) get(b.min).upper = i
    if (b.max < 100) get(b.max + 1).lower = i
  })
  return [...map.values()].sort((a, b) => a.at - b.at)
}

type Props = {
  bands: ThresholdBand[]
  issues: BandIssue[]
  histogram: { count: number; color: string }[]
  readOnly: boolean
  onMoveEdge: (edge: Edge, at: number) => void
}

export function BandBar({ bands, issues, histogram, readOnly, onMoveEdge }: Props) {
  const barRef = useRef<HTMLDivElement>(null)
  const runs = runsOf(bands)
  const edges = edgesOf(bands)
  const maxCount = Math.max(1, ...histogram.map((h) => h.count))
  const firstIssue = issues[0]

  const startDrag = (edge: Edge) => (e: ReactPointerEvent) => {
    if (readOnly) return
    e.preventDefault()
    const el = barRef.current!
    const move = (ev: PointerEvent) => {
      const { left, width } = el.getBoundingClientRect()
      const at = Math.round(((ev.clientX - left) / width) * SCALE)
      const lo = edge.lower != null ? bands[edge.lower].min + 1 : 1
      const hi = edge.upper != null ? bands[edge.upper].max : 100
      onMoveEdge(edge, Math.max(lo, Math.min(hi, at)))
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  return (
    <div className="flex flex-col px-5 pt-[22px]">
      {/* Distribution of current totals, 5-point bins */}
      <div className="flex h-16 items-end gap-0.5 px-px">
        {histogram.map((h, i) => (
          <div
            key={i}
            title={`${i * 5}–${i * 5 + 4}: ${h.count} students`}
            className="flex-1 rounded-t-[2px]"
            style={{ height: `${Math.max(2, Math.round((h.count / maxCount) * 100))}%`, background: h.color }}
          />
        ))}
      </div>

      <div ref={barRef} className="relative flex h-[30px] overflow-hidden rounded-md border">
        {runs.map((r) => {
          const width = { width: pct(r.to - r.from + 1) }
          if (r.owners.length !== 1) {
            return (
              <div
                key={r.from}
                title={r.owners.length ? `Overlap ${formatRange(r.from, r.to)}` : `Gap ${formatRange(r.from, r.to)}`}
                style={{ ...width, background: 'repeating-linear-gradient(135deg,#dc2626 0 2px,#fecaca 2px 4px)' }}
              />
            )
          }
          const b = bands[r.owners[0]]
          const meta = BAND_META[b.kind]
          return (
            <div
              key={r.from}
              className="flex items-center overflow-hidden border-l border-white pl-2.5 text-xs font-medium whitespace-nowrap first:border-l-0"
              style={{ ...width, background: meta.bar, color: meta.text }}
            >
              {meta.name}
              {b.kind === 'penalty' && b.label ? ` · ${b.label}` : ''}
            </div>
          )
        })}
      </div>

      <div className="relative h-0">
        {edges.map((edge) => {
          const bad = edge.lower == null || edge.upper == null
          return (
            <div
              key={`${edge.at}-${edge.lower}-${edge.upper}`}
              role="slider"
              aria-label={`Boundary at ${edge.at}`}
              aria-valuenow={edge.at}
              aria-valuemin={0}
              aria-valuemax={100}
              tabIndex={readOnly ? -1 : 0}
              onPointerDown={startDrag(edge)}
              onKeyDown={(e) => {
                if (readOnly) return
                const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
                if (!d) return
                e.preventDefault()
                onMoveEdge(edge, edge.at + d)
              }}
              className={cn(
                'absolute -top-[37px] h-[38px] w-2.5 -translate-x-1/2 rounded border-[1.5px] bg-white outline-none focus-visible:ring-3 focus-visible:ring-brand-200',
                bad ? 'border-red-600 shadow-[0_0_0_3px_rgba(220,38,38,.15)]' : 'border-zinc-600',
                !readOnly && 'cursor-ew-resize',
              )}
              style={{ left: pct(edge.at) }}
            />
          )
        })}
        {firstIssue && (
          <div
            className="absolute -top-16 flex h-5 -translate-x-1/2 items-center rounded bg-red-600 px-1.5 text-[11px] font-semibold whitespace-nowrap text-white"
            style={{ left: pct((firstIssue.from + firstIssue.to + 1) / 2) }}
          >
            {firstIssue.type === 'gap' ? 'Gap' : 'Overlap'} · {formatRange(firstIssue.from, firstIssue.to)}
          </div>
        )}
      </div>

      <div className="relative h-5 pt-1.5 text-[11px] text-zinc-400">
        {Array.from({ length: 11 }, (_, i) => i * 10).map((t) => (
          <span key={t} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: pct(t === 100 ? SCALE : t) }}>
            {t}
          </span>
        ))}
      </div>
    </div>
  )
}

export type { Edge }
