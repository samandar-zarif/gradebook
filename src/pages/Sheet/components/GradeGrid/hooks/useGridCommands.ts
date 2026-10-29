import { useCallback, type Dispatch, type SetStateAction } from 'react'
import type { GradeChange, GradeMap, Lesson } from '@/shared/types'
import { gradeKey } from '@/shared/utils'
import type { CellMode, Pasted, Range, Sel, SheetRow } from '../types'
import { parseScore, parseTsv, toTsv } from '../utils'

type Args = {
  rows: SheetRow[]
  lessons: Lesson[]
  grades: GradeMap
  modeOf: (lesson: Lesson) => CellMode
  range: Range
  maxR: number
  maxC: number
  onCommit: (changes: GradeChange[]) => void
  setSel: Dispatch<SetStateAction<Sel>>
  setPasted: Dispatch<SetStateAction<Pasted | null>>
}

/** Cell reads plus the range commands: clear, paste (TSV from Excel/Sheets) and copy. */
export function useGridCommands({ rows, lessons, grades, modeOf, range, maxR, maxC, onCommit, setSel, setPasted }: Args) {
  const editable = useCallback(
    (r: number, c: number) => !!rows[r] && !!lessons[c] && modeOf(lessons[c]) === 'edit',
    [rows, lessons, modeOf],
  )
  const valueAt = useCallback(
    (r: number, c: number) => grades.get(gradeKey(rows[r].student.id, lessons[c].id)) ?? null,
    [grades, rows, lessons],
  )

  const clearRange = () => {
    const changes: GradeChange[] = []
    for (let r = range.r0; r <= range.r1; r++)
      for (let c = range.c0; c <= range.c1; c++)
        if (editable(r, c) && valueAt(r, c) != null)
          changes.push({ studentId: rows[r].student.id, lessonId: lessons[c].id, value: null })
    if (changes.length) onCommit(changes)
  }

  const pasteText = (text: string) => {
    if (!rows.length || !lessons.length) return
    let block = parseTsv(text)
    // A single copied value fills the whole selected range, like Excel.
    if (block.length === 1 && block[0].length === 1 && (range.r1 > range.r0 || range.c1 > range.c0)) {
      block = Array.from({ length: range.r1 - range.r0 + 1 }, () => Array(range.c1 - range.c0 + 1).fill(block[0][0]))
    }
    const changes: GradeChange[] = []
    let skipped = 0
    const r1 = Math.min(maxR, range.r0 + block.length - 1)
    const c1 = Math.min(maxC, range.c0 + Math.max(...block.map((b) => b.length)) - 1)
    block.forEach((line, i) =>
      line.forEach((raw, j) => {
        const r = range.r0 + i
        const c = range.c0 + j
        if (r > maxR || c > maxC) return
        const v = parseScore(raw)
        if (v === undefined || !editable(r, c)) return void skipped++
        if (v !== valueAt(r, c)) changes.push({ studentId: rows[r].student.id, lessonId: lessons[c].id, value: v })
      }),
    )
    if (changes.length) onCommit(changes)
    setSel({ anchor: { r: range.r0, c: range.c0 }, focus: { r: r1, c: c1 } })
    setPasted({ r0: range.r0, c0: range.c0, r1, c1, count: changes.length, skipped })
  }

  const copyText = () => {
    const out: (number | null)[][] = []
    for (let r = range.r0; r <= range.r1; r++) {
      const line: (number | null)[] = []
      for (let c = range.c0; c <= range.c1; c++) line.push(valueAt(r, c))
      out.push(line)
    }
    return toTsv(out)
  }

  return { editable, valueAt, clearRange, pasteText, copyText }
}
