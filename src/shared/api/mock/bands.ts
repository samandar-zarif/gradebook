import type { TThresholdBand } from '@/shared/types'
import { db, sleep } from './db'

// select * from threshold_rules where course_id = …
export async function fetchBands(courseId: string): Promise<TThresholdBand[]> {
  await sleep(150, 250)
  return db[courseId].bands.map((b) => ({ ...b }))
}

// rpc('replace_threshold_rules', …) — validated again in SQL
export async function saveBands(courseId: string, bands: TThresholdBand[]): Promise<void> {
  await sleep(400, 700)
  db[courseId].bands = bands.map((b) => ({ ...b }))
}
