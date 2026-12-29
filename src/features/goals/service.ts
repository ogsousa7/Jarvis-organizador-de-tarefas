import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { CreateGoalInput, UpdateGoalInput } from "./schemas";

const goalInclude = {
  cards: {
    orderBy: [{ status: "asc" }, { position: "asc" }, { createdAt: "asc" }],
    include: {
      category: true,
      tags: {
        orderBy: { name: "asc" },
      },
      tasks: {
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      },
    },
  },
} satisfies Prisma.GoalInclude;

type GoalPayload = Prisma.GoalGetPayload<{
  include: typeof goalInclude;
}>;

export interface GoalProgress {
  totalCards: number;
  doneCards: number;
  totalTasks: number;
  doneTasks: number;
  percentage: number;
}

export type GoalWithProgress = GoalPayload & {
  progress: GoalProgress;
};

interface CardProgressSource {
  status: string;
  tasks: ReadonlyArray<{ done: boolean }>;
}

/**
 * Calcula o progresso de um objetivo combinando o status dos cartões ligados
 * e o andamento do checklist de tarefas de cada cartão.
 *
 * - Cartão com status DONE conta como 100% (1.0).
 * - Cartão não concluído com tarefas conta proporcionalmente (doneTasks / totalTasks).
 * - Cartão não concluído sem tarefas conta como 0%.
 */
export function calculateGoalProgress(
  cards: ReadonlyArray<CardProgressSource>,
): GoalProgress {
  const totalCards = cards.length;
  let doneCards = 0;
  let totalTasks = 0;
  let doneTasks = 0;
  let progressAccumulator = 0;

  for (const card of cards) {
    const cardTotalTasks = card.tasks.length;
    const cardDoneTasks = card.tasks.filter((task) => task.done).length;

    totalTasks += cardTotalTasks;
    doneTasks += cardDoneTasks;

    if (card.status === "DONE") {
      doneCards += 1;
      progressAccumulator += 1;
    } else if (cardTotalTasks > 0) {
      progressAccumulator += cardDoneTasks / cardTotalTasks;
    }
  }

  const percentage =
    totalCards === 0 ? 0 : Math.round((progressAccumulator / totalCards) * 100);

  return {
    totalCards,
    doneCards,
    totalTasks,
    doneTasks,
    percentage,
  };
}

function attachProgress(goal: GoalPayload): GoalWithProgress {
  return {
    ...goal,
    progress: calculateGoalProgress(goal.cards),
  };
}

export async function listGoals(): Promise<GoalWithProgress[]> {
  const goals = await db.goal.findMany({
    include: goalInclude,
    orderBy: [{ createdAt: "desc" }],
  });

  return goals.map(attachProgress);
}

export async function getGoalById(id: string): Promise<GoalWithProgress> {
  const goal = await db.goal.findUnique({
    where: { id },
    include: goalInclude,
  });

  if (!goal) {
    throw new NotFoundError("Objetivo não encontrado");
  }

  return attachProgress(goal);
}

export async function createGoal(
  input: CreateGoalInput,
): Promise<GoalWithProgress> {
  const goal = await db.goal.create({
    data: {
      title: input.title,
      description: input.description ?? null,
      targetDate: input.targetDate ?? null,
      status: input.status,
    },
    include: goalInclude,
  });

  return attachProgress(goal);
}

export async function updateGoal(
  id: string,
  input: UpdateGoalInput,
): Promise<GoalWithProgress> {
  const existing = await db.goal.findUnique({ where: { id } });

  if (!existing) {
    throw new NotFoundError("Objetivo não encontrado");
  }

  const updated = await db.goal.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.targetDate !== undefined
        ? { targetDate: input.targetDate }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: goalInclude,
  });

  return attachProgress(updated);
}

export async function deleteGoal(id: string): Promise<void> {
  const existing = await db.goal.findUnique({ where: { id } });

  if (!existing) {
    throw new NotFoundError("Objetivo não encontrado");
  }

  await db.goal.delete({ where: { id } });
}
