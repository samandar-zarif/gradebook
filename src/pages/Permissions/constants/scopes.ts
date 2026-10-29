import type { TScope } from '@/shared/types'

export const SCOPES: { id: TScope; label: string; desc: string; cell: string; swatch: string }[] = [
  { id: 'none', label: 'None', desc: 'Action hidden for this role', cell: 'bg-surface text-zinc-400', swatch: 'bg-surface border border-[#ececef]' },
  { id: 'own', label: 'Own', desc: 'Only records they created', cell: 'bg-brand-50 text-brand-500', swatch: 'bg-brand-50' },
  { id: 'assigned_courses', label: 'Assigned courses', desc: 'Courses they are staffed on', cell: 'bg-brand-200 text-brand-700', swatch: 'bg-brand-200' },
  { id: 'tenant', label: 'Tenant', desc: 'Every course in the academy', cell: 'bg-brand-300 text-brand-800', swatch: 'bg-brand-300' },
]
export const RANK: Record<TScope, number> = { none: 0, own: 1, assigned_courses: 2, tenant: 3 }
