import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { GoalsSkeleton } from "@/components/goals/GoalsSkeleton";
import { GoalsWorkspace } from "@/components/goals/GoalsWorkspace";
import { listGoals } from "@/features/goals/service";
import { serializeGoal } from "@/lib/serializers";

export const metadata: Metadata = {
  title: "Objetivos",
};

async function GoalsDataLoader() {
  await connection();
  const goals = await listGoals();
  return <GoalsWorkspace initialGoals={goals.map(serializeGoal)} />;
}

export default function GoalsPage() {
  return (
    <Suspense fallback={<GoalsSkeleton />}>
      <GoalsDataLoader />
    </Suspense>
  );
}
