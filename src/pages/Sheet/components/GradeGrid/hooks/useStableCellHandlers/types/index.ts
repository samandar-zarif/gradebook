export type TCellHandlers = {
  down: (r: number, c: number, shift: boolean) => void
  enter: (r: number, c: number) => void
  dbl: (r: number, c: number) => void
}
