import type { TLesson } from '@/shared/types'

/** CONTEXT: the topic is optional; the number is always shown ("L23 · Arrays" or "L23"). */
export const lessonTitle = (l: TLesson) => (l.title ? `L${l.number} · ${l.title}` : `L${l.number}`)
