import { cn } from '@/shared/lib/cn'

/** NavLink className for a sidebar item. */
export const itemClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-[30px] items-center gap-2.5 rounded-md px-2 font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
    isActive && 'bg-[#ececef] font-semibold text-zinc-900 hover:bg-[#ececef]',
  )
