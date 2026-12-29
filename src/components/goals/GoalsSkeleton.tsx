import { Skeleton } from "@/components/ui/Skeleton";

export function GoalsSkeleton() {
  return (
    <div
      aria-label="Carregando objetivos"
      className="flex flex-col gap-6 p-4 sm:p-6"
    >
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Skeleton className="h-20 rounded-md" />
        <Skeleton className="h-20 rounded-md" />
        <Skeleton className="h-20 rounded-md" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Skeleton className="lg:col-span-2 h-60 rounded-md" />
        <Skeleton className="h-60 rounded-md" />
        <Skeleton className="h-52 rounded-md" />
        <Skeleton className="h-52 rounded-md" />
      </div>
    </div>
  );
}
