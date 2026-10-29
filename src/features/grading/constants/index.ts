import type { TBandKind } from '@/shared/types'

export const BAND_META: Record<TBandKind, { name: string; swatch: string; badge: string; bar: string; text: string; hist: string }> = {
  gift: { name: 'Gift', swatch: '#22c55e', badge: 'bg-[#ecfdf3] text-[#15803d] border-[#bbf7d0]', bar: '#dcfce7', text: '#15803d', hist: '#86efac' },
  none: { name: 'No outcome', swatch: '#d4d4d8', badge: 'bg-transparent text-[#a1a1aa] border-transparent', bar: '#f4f4f5', text: '#71717a', hist: '#d4d4d8' },
  warning: { name: 'Warning', swatch: '#f59e0b', badge: 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]', bar: '#fef3c7', text: '#b45309', hist: '#fcd34d' },
  penalty: { name: 'Penalty', swatch: '#ef4444', badge: 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]', bar: '#fee2e2', text: '#b91c1c', hist: '#fca5a5' },
}

export const BAND_ORDER: TBandKind[] = ['gift', 'none', 'warning', 'penalty']
