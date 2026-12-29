import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { BoardSkeleton } from "@/components/board/BoardSkeleton";
import { BoardWorkspace } from "@/components/board/BoardWorkspace";
import { listCards } from "@/features/cards/service";
import { listCategories } from "@/features/categories/service";
import { listGoals } from "@/features/goals/service";
import {
  serializeCard,
  serializeCategory,
  serializeGoal,
} from "@/lib/serializers";

export const metadata: Metadata = {
  title: "Quadro",
};

interface HomePageProps {
  searchParams: Promise<{
    goalId?: string;
    cardId?: string;
  }>;
}

async function BoardDataLoader({
  searchParams,
}: {
  searchParams: HomePageProps["searchParams"];
}) {
  await connection();

  const [resolvedParams, cards, goals, categories] = await Promise.all([
    searchParams,
    listCards({}),
    listGoals(),
    listCategories(),
  ]);

  return (
    <BoardWorkspace
      initialCards={cards.map(serializeCard)}
      initialGoals={goals.map(serializeGoal)}
      initialCategories={categories.map(serializeCategory)}
      initialGoalId={resolvedParams.goalId ?? ""}
      initialCardId={resolvedParams.cardId ?? ""}
    />
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={<BoardSkeleton />}>
      <BoardDataLoader searchParams={searchParams} />
    </Suspense>
  );
}
