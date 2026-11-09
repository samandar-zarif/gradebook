import type { TApplication } from '@/shared/auth'

export type TApplicationStatusProps = { application: TApplication; onCheck: () => void; checking: boolean }
