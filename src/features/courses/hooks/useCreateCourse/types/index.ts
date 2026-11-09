export type TCreateCourse = {
  tenantId: string
  name: string
  startsOn: string
  endsOn: string
  /** ISO weekdays, 1 = Monday … 7 = Sunday; empty = no lessons */
  weekdays: number[]
}
