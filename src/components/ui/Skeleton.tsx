import type { ReactNode } from 'react'

interface SkeletonProps {
  className?: string
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`animate-pulse rounded-md bg-divider ${className}`} />
}

export function SkeletonCard() {
  return (
    <div className="rounded-[14px] border border-line bg-white p-5 shadow-[var(--shadow-card)]">
      <Skeleton className="h-9 w-9 rounded-[10px]" />
      <Skeleton className="mt-4 h-7 w-16" />
      <Skeleton className="mt-2 h-3.5 w-24" />
      <Skeleton className="mt-1.5 h-3 w-32" />
    </div>
  )
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-[14px] border border-line bg-white p-5 shadow-[var(--shadow-card)]">
      <Skeleton className="h-5 w-40" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function SkeletonPanel({ children }: { children?: ReactNode }) {
  return <div className="rounded-[14px] border border-line bg-white p-5 shadow-[var(--shadow-card)]">{children}</div>
}
