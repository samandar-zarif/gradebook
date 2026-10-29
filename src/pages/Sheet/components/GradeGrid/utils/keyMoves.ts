import type { TPos } from '../types'

/** Where each navigation key moves the active cell (⌘/Ctrl jumps to the edge). */
export function keyMoves(active: TPos, mod: boolean, maxR: number, maxC: number, page: number): Record<string, TPos> {
  return {
    ArrowUp: { r: mod ? 0 : active.r - 1, c: active.c },
    ArrowDown: { r: mod ? maxR : active.r + 1, c: active.c },
    ArrowLeft: { r: active.r, c: mod ? 0 : active.c - 1 },
    ArrowRight: { r: active.r, c: mod ? maxC : active.c + 1 },
    PageUp: { r: active.r - page, c: active.c },
    PageDown: { r: active.r + page, c: active.c },
    Home: { r: mod ? 0 : active.r, c: 0 },
    End: { r: mod ? maxR : active.r, c: maxC },
  }
}
