import { useMemo, useState } from 'react'
import { getCoreRowModel, getFilteredRowModel, useReactTable, type ColumnFiltersState } from '@tanstack/react-table'
import type { TBandKind } from '@/shared/types'
import type { TSummaryRow } from '../../types'
import { COLUMNS } from './constants'

/** Search, outcome and missing-grade filters, applied through TanStack Table column filters. */
export function useSheetFilters(rows: TSummaryRow[]) {
  const [search, setSearch] = useState('')
  const [outcomes, setOutcomes] = useState<TBandKind[]>([])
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
    columns: COLUMNS,
    state: { columnFilters },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getRowId: (r) => r.student.id,
  })
  const filteredRows = table.getRowModel().rows
  const gridRows = useMemo(() => filteredRows.map((r) => r.original), [filteredRows])
  return { search, setSearch, outcomes, setOutcomes, missingOnly, setMissingOnly, gridRows }
}
