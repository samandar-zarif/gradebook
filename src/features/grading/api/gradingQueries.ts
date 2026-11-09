import { queryOptions } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import type { TBandKind, TThresholdBand } from '@/shared/types'
import { fetchHistory } from './fetchHistory'
import { fetchSheet } from './fetchSheet'

async function fetchBands(courseId: string): Promise<TThresholdBand[]> {
  const rows = unwrap(
    await supabase.from('threshold_rules').select('min_score, max_score, kind, label').eq('course_id', courseId).order('min_score', { ascending: false }),
  )
  return rows.map((b) => ({ kind: b.kind as TBandKind, min: b.min_score, max: b.max_score, label: b.label }))
}

export const gradingQueries = {
  sheet: (courseId: string) =>
    queryOptions({
      queryKey: ['sheet', courseId],
      queryFn: () => fetchSheet(courseId),
      staleTime: Infinity, // grid edits update the cache directly
    }),
  bands: (courseId: string) =>
    queryOptions({
      queryKey: ['bands', courseId],
      queryFn: () => fetchBands(courseId),
    }),
  history: (lessonId: string, memberId: string) =>
    queryOptions({
      queryKey: ['gradeHistory', lessonId, memberId],
      queryFn: () => fetchHistory(lessonId, memberId),
    }),
}

/** Course list key root (owned by features/courses); grade changes move its averages. */
export const COURSES_KEY = ['courses'] as const
