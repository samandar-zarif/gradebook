import type { TApplicationValues } from '../schemas'

export const SIZES: { value: TApplicationValues['size']; label: string }[] = [
  { value: '1-50', label: '1–50' },
  { value: '51-200', label: '51–200' },
  { value: '201-1000', label: '201–1,000' },
  { value: '1000+', label: '1,000+' },
]
