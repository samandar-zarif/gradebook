export const APPLICATIONS_KEY = ['applications'] as const

export const SIZE_LABEL: Record<string, string> = { '1-50': '1–50', '51-200': '51–200', '201-1000': '201–1,000', '1000+': '1,000+' }

export const STATUS_CHIP: Record<string, string> = {
  pending: 'border-[#fde68a] bg-[#fffbeb] text-[#b45309]',
  approved: 'border-[#bbf7d0] bg-[#ecfdf3] text-[#15803d]',
  rejected: 'border-zinc-200 bg-zinc-50 text-zinc-500',
}
