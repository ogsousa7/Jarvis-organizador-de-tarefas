import { Skeleton } from "@/components/ui/Skeleton";

export function SettingsSkeleton() {
  return (
    <div
      aria-label="Carregando configurações"
      className="flex flex-col gap-6 p-5 sm:p-7"
    >
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="h-4 w-80" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Skeleton className="lg:col-span-5 h-72 rounded-2xl" />
        <Skeleton className="lg:col-span-7 h-72 rounded-2xl" />
      </div>
    </div>
  );
}
