import { useCallback, useLayoutEffect, useRef } from 'react'

type CellHandlers = {
  down: (r: number, c: number, shift: boolean) => void
  enter: (r: number, c: number) => void
  dbl: (r: number, c: number) => void
}

/** Stable handlers for memoised rows: they call the latest closures through a ref. */
export function useStableCellHandlers(handlers: CellHandlers) {
  const latest = useRef(handlers)
  useLayoutEffect(() => {
    latest.current = handlers
  })
  const onCellDown = useCallback((r: number, c: number, shift: boolean) => latest.current.down(r, c, shift), [])
  const onCellEnter = useCallback((r: number, c: number) => latest.current.enter(r, c), [])
  const onCellDouble = useCallback((r: number, c: number) => latest.current.dbl(r, c), [])
  return { onCellDown, onCellEnter, onCellDouble }
}
