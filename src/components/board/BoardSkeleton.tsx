import { Skeleton } from "@/components/ui/Skeleton";

export function BoardSkeleton() {
  return (
    <div
      aria-label="Carregando quadro Kanban"
      className="flex flex-col gap-5 p-4 sm:p-6"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-6 w-28" />
        </div>
        <Skeleton className="h-5 w-44" />
      </div>

      {/* Quick capture skeleton */}
      <Skeleton className="h-16 w-full rounded-lg" />

      {/* Filters skeleton */}
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-24" />
      </div>

      {/* Columns skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, colIdx) => (
          <div
            key={colIdx}
            className="rounded-md bg-surface-container-lowest border border-outline-variant p-3 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-7" />
            </div>
            <Skeleton className="h-36 w-full rounded-md" />
            <Skeleton className="h-32 w-full rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
