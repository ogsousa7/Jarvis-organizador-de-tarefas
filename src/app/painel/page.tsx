import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { listCards } from "@/features/cards/service";
import { listCategories } from "@/features/categories/service";
import { getFocusStats } from "@/features/focus/service";
import { listGoals } from "@/features/goals/service";
import {
  serializeCard,
  serializeCategory,
  serializeGoal,
} from "@/lib/serializers";

export const metadata: Metadata = {
  title: "Painel",
};

async function DashboardDataLoader() {
  await connection();

  const serverNow = new Date();
  const [cards, goals, categories, focusStats] = await Promise.all([
    listCards({}),
    listGoals(),
    listCategories(),
    getFocusStats(serverNow),
  ]);

  return (
    <DashboardView
      cards={cards.map(serializeCard)}
      goals={goals.map(serializeGoal)}
      categories={categories.map(serializeCategory)}
      initialFocusStats={focusStats}
      serverNowIso={serverNow.toISOString()}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardDataLoader />
    </Suspense>
  );
}
