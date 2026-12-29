import { Skeleton } from "@/components/ui/Skeleton";

export function DashboardSkeleton() {
  return (
    <div
      aria-label="Carregando painel"
      className="flex flex-col gap-6 p-4 sm:p-6"
    >
      <Skeleton className="h-40 w-full rounded-lg" />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-4">
        <Skeleton className="sm:col-span-2 xl:col-span-4 h-28 rounded-md" />
        <Skeleton className="xl:col-span-3 h-28 rounded-md" />
        <Skeleton className="xl:col-span-3 h-28 rounded-md" />
        <Skeleton className="xl:col-span-2 h-28 rounded-md" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Skeleton className="lg:col-span-7 h-64 rounded-md" />
        <Skeleton className="lg:col-span-5 h-64 rounded-md" />
      </div>

      <Skeleton className="h-44 w-full rounded-md" />
    </div>
  );
}
