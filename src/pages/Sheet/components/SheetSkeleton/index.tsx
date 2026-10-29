export function SheetSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="h-14 border-b border-line" />
      <div className="h-11 border-b" />
      <div className="flex flex-col gap-3 p-5">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="h-4 animate-pulse rounded bg-zinc-100" style={{ width: `${60 + ((i * 37) % 40)}%` }} />
        ))}
      </div>
    </div>
  )
}
