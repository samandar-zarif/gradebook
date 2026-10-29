import { cn } from '@/shared/lib/cn'

export function LessonRow({ title, meta, score, muted }: { title: string; meta: string; score: string; muted?: boolean }) {
  return (
    <div className={cn('flex h-[52px] items-center gap-3 border-b border-line-soft px-3.5 last:border-b-0', muted && 'text-zinc-400')}>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{title}</div>
        <div className="text-xs text-zinc-400">{meta}</div>
      </div>
      <span className="text-base font-semibold">{score}</span>
    </div>
  )
}
