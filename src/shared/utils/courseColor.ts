// CONTEXT: no stored course colour. The dot is derived from the course id, so it is stable
// everywhere the course appears.
const COLORS = ['#5b3df5', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']

export function courseColor(courseId: string) {
  let hash = 0
  for (const ch of courseId) hash = (hash * 31 + ch.charCodeAt(0)) | 0
  return COLORS[Math.abs(hash) % COLORS.length]
}
