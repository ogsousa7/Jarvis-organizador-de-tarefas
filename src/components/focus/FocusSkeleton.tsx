import { Skeleton } from "@/components/ui/Skeleton";

export function FocusSkeleton() {
  return (
    <div
      aria-label="Carregando módulo de foco"
      className="flex flex-col gap-6 p-5 sm:p-7 min-h-full"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-36 rounded-full" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Skeleton className="lg:col-span-7 h-[460px] rounded-2xl" />
        <Skeleton className="lg:col-span-5 h-[460px] rounded-2xl" />
      </div>

      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}
