import { useMemo, useState } from 'react'
import { getCoreRowModel, getFilteredRowModel, useReactTable, type ColumnDef, type ColumnFiltersState } from '@tanstack/react-table'
import type { BandKind } from '@/shared/types'
import type { SummaryRow } from '../types'

const columns: ColumnDef<SummaryRow>[] = [
  { id: 'student', accessorFn: (r) => r.student.name, filterFn: 'includesString' },
  {
    id: 'outcome',
    accessorFn: (r) => r.outcome?.kind,
    filterFn: (row, id, kinds: BandKind[]) => kinds.includes(row.getValue(id)),
  },
  { id: 'missing', accessorFn: (r) => r.missing, filterFn: 'equals' },
]

/** Search, outcome and missing-grade filters, applied through TanStack Table column filters. */
export function useSheetFilters(rows: SummaryRow[]) {
  const [search, setSearch] = useState('')
  const [outcomes, setOutcomes] = useState<BandKind[]>([])
  const [missingOnly, setMissingOnly] = useState(false)
  const columnFilters = useMemo<ColumnFiltersState>(
    () => [
      ...(search ? [{ id: 'student', value: search }] : []),
      ...(outcomes.length ? [{ id: 'outcome', value: outcomes }] : []),
      ...(missingOnly ? [{ id: 'missing', value: true }] : []),
    ],
    [search, outcomes, missingOnly],
  )
  const table = useReactTable({
    data: rows,
    columns,
    state: { columnFilters },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getRowId: (r) => r.student.id,
  })
  const filteredRows = table.getRowModel().rows
  const gridRows = useMemo(() => filteredRows.map((r) => r.original), [filteredRows])
  return { search, setSearch, outcomes, setOutcomes, missingOnly, setMissingOnly, gridRows }
}
