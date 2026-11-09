/** How many lessons create_course will generate: one per chosen weekday, start and end included. */
export function countLessons(startsOn: string, endsOn: string, days: number[]) {
  if (!startsOn || !endsOn || endsOn < startsOn || days.length === 0) return 0
  let n = 0
  const d = new Date(`${startsOn}T00:00:00`)
  const end = new Date(`${endsOn}T00:00:00`)
  for (; d <= end && n < 10_000; d.setDate(d.getDate() + 1)) if (days.includes(d.getDay() || 7)) n++
  return n
}
