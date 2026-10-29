import type { KeyboardEvent } from 'react'
import type { TPos } from '../types'
import { keyMoves } from './keyMoves'

type TGridKeyContext = {
  active: TPos
  maxR: number
  maxC: number
  /** Rows per PageUp / PageDown. */
  page: number
  select: (focus: TPos, extend?: boolean) => void
  selectAll: () => void
  undo: () => void
  startEdit: (draft?: string) => void
  clearRange: () => void
}

/** Spreadsheet keys on the grid (not while a cell editor is open). */
export function handleGridKey(e: KeyboardEvent, { active, maxR, maxC, page, select, selectAll, undo, startEdit, clearRange }: TGridKeyContext) {
  const mod = e.metaKey || e.ctrlKey
  const move = keyMoves(active, mod, maxR, maxC, page)[e.key]
  if (move) {
    e.preventDefault()
    return select(move, e.shiftKey)
  }
  if (e.key === 'Tab') {
    e.preventDefault()
    return select({ r: active.r, c: active.c + (e.shiftKey ? -1 : 1) })
  }
  if (mod && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    return undo()
  }
  if (mod && e.key.toLowerCase() === 'a') {
    e.preventDefault()
    return selectAll()
  }
  if (mod) return // let copy / paste events fire
  if (e.key === 'Enter' || e.key === 'F2') {
    e.preventDefault()
    return startEdit()
  }
  if (e.key === 'Backspace' || e.key === 'Delete') {
    e.preventDefault()
    return clearRange()
  }
  if (/^[0-9]$/.test(e.key)) {
    e.preventDefault()
    return startEdit(e.key)
  }
}
