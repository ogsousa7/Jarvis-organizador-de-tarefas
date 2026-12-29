import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { CategoriesManager } from "@/components/settings/CategoriesManager";
import { DataExportCard } from "@/components/settings/DataExportCard";
import { SettingsSkeleton } from "@/components/settings/SettingsSkeleton";
import { listCategories } from "@/features/categories/service";
import { serializeCategory } from "@/lib/serializers";

export const metadata: Metadata = {
  title: "Configurações",
};

async function CategoriesDataLoader() {
  await connection();
  const categories = await listCategories();
  return (
    <div className="flex flex-col">
      <div>
        <CategoriesManager
          initialCategories={categories.map(serializeCategory)}
        />
      </div>
      <DataExportCard />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <CategoriesDataLoader />
    </Suspense>
  );
}
