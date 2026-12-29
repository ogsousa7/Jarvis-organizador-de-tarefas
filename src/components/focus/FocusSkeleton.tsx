import { Skeleton } from "@/components/ui/Skeleton";

export function FocusSkeleton() {
  return (
    <div
      aria-label="Carregando módulo de foco"
      className="flex flex-col gap-6 p-4 sm:p-6 min-h-full"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-36 rounded-sm" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Skeleton className="h-24 rounded-md" />
        <Skeleton className="h-24 rounded-md" />
        <Skeleton className="h-24 rounded-md" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Skeleton className="lg:col-span-7 h-[460px] rounded-lg" />
        <Skeleton className="lg:col-span-5 h-[460px] rounded-lg" />
      </div>

      <Skeleton className="h-56 w-full rounded-md" />
    </div>
  );
}
