import type { ColumnDef } from '@tanstack/react-table'
import type { TBandKind } from '@/shared/types'
import type { TSummaryRow } from '../../../types'

export const COLUMNS: ColumnDef<TSummaryRow>[] = [
  { id: 'student', accessorFn: (r) => r.student.name, filterFn: 'includesString' },
  {
    id: 'outcome',
    accessorFn: (r) => r.outcome?.kind,
    filterFn: (row, id, kinds: TBandKind[]) => kinds.includes(row.getValue(id)),
  },
  { id: 'missing', accessorFn: (r) => r.missing, filterFn: 'equals' },
]
