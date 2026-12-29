import { Skeleton } from "@/components/ui/Skeleton";

export function DashboardSkeleton() {
  return (
    <div
      aria-label="Carregando painel"
      className="flex flex-col gap-6 p-5 sm:p-7"
    >
      <Skeleton className="h-44 w-full rounded-2xl" />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-4">
        <Skeleton className="sm:col-span-2 xl:col-span-4 h-28 rounded-2xl" />
        <Skeleton className="xl:col-span-2 h-28 rounded-2xl" />
        <Skeleton className="xl:col-span-3 h-28 rounded-2xl" />
        <Skeleton className="xl:col-span-3 h-28 rounded-2xl" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Skeleton className="lg:col-span-7 h-64 rounded-2xl" />
        <Skeleton className="lg:col-span-5 h-64 rounded-2xl" />
      </div>

      <Skeleton className="h-44 w-full rounded-2xl" />
    </div>
  );
}
