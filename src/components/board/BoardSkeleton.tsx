import { Skeleton } from "@/components/ui/Skeleton";

export function BoardSkeleton() {
  return (
    <div
      aria-label="Carregando quadro Kanban"
      className="flex flex-col gap-6 p-5 sm:p-7"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
        <Skeleton className="h-5 w-40" />
      </div>

      {/* Quick capture skeleton */}
      <Skeleton className="h-16 w-full rounded-2xl" />

      {/* Filters skeleton */}
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-8 w-64 rounded-full" />
        <Skeleton className="h-8 w-20 rounded-full" />
        <Skeleton className="h-8 w-28 rounded-full" />
        <Skeleton className="h-8 w-28 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>

      {/* Columns skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, colIdx) => (
          <div
            key={colIdx}
            className="rounded-2xl bg-surface-container-lowest/90 border border-outline-variant p-3.5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-7 rounded-full" />
            </div>
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
