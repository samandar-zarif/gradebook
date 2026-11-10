import type { CSSProperties } from 'react'

/** Matrix columns: the action name, then one column per role of the school (platform roles and the school's own). */
export const matrixGrid = (roleCount: number): CSSProperties => ({
  gridTemplateColumns: `250px repeat(${roleCount}, minmax(170px, 1fr))`,
})
