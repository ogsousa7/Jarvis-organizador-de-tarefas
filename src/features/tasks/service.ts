import type { Task } from "@prisma/client";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { CreateTaskInput, UpdateTaskInput } from "./schemas";

function clampPosition(position: number, maxIndex: number): number {
  return Math.max(0, Math.min(position, maxIndex));
}

export async function createTask(
  cardId: string,
  input: CreateTaskInput,
): Promise<Task> {
  return db.$transaction(async (tx) => {
    const card = await tx.card.findUnique({
      where: { id: cardId },
      select: { id: true },
    });

    if (!card) {
      throw new NotFoundError("Cartão não encontrado");
    }

    const siblings = await tx.task.findMany({
      where: { cardId },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      select: { id: true, position: true },
    });

    const targetPosition =
      input.position !== undefined
        ? clampPosition(input.position, siblings.length)
        : siblings.length;

    for (let index = targetPosition; index < siblings.length; index += 1) {
      const sibling = siblings[index];
      const nextPosition = index + 1;
      if (sibling.position !== nextPosition) {
        await tx.task.update({
          where: { id: sibling.id },
          data: { position: nextPosition },
        });
      }
    }

    return tx.task.create({
      data: {
        cardId,
        title: input.title,
        done: input.done,
        position: targetPosition,
      },
    });
  });
}

export async function updateTask(
  id: string,
  input: UpdateTaskInput,
): Promise<Task> {
  return db.$transaction(async (tx) => {
    const existing = await tx.task.findUnique({
      where: { id },
      select: { id: true, cardId: true, position: true },
    });

    if (!existing) {
      throw new NotFoundError("Tarefa não encontrada");
    }

    const baseData = {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.done !== undefined ? { done: input.done } : {}),
    };

    if (input.position === undefined || input.position === existing.position) {
      return tx.task.update({
        where: { id },
        data: baseData,
      });
    }

    const siblings = await tx.task.findMany({
      where: { cardId: existing.cardId, id: { not: id } },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      select: { id: true, position: true },
    });

    const targetPosition = clampPosition(input.position, siblings.length);
    const siblingPositionById = new Map(
      siblings.map((task) => [task.id, task.position]),
    );
    const orderedIds = siblings.map((task) => task.id);
    orderedIds.splice(targetPosition, 0, id);

    for (let index = 0; index < orderedIds.length; index += 1) {
      const taskId = orderedIds[index];
      if (taskId === id) {
        await tx.task.update({
          where: { id },
          data: {
            ...baseData,
            position: index,
          },
        });
      } else if (siblingPositionById.get(taskId) !== index) {
        await tx.task.update({
          where: { id: taskId },
          data: { position: index },
        });
      }
    }

    return tx.task.findUniqueOrThrow({ where: { id } });
  });
}

export async function deleteTask(id: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const existing = await tx.task.findUnique({
      where: { id },
      select: { id: true, cardId: true },
    });

    if (!existing) {
      throw new NotFoundError("Tarefa não encontrada");
    }

    await tx.task.delete({ where: { id } });

    const remaining = await tx.task.findMany({
      where: { cardId: existing.cardId },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      select: { id: true, position: true },
    });

    for (let index = 0; index < remaining.length; index += 1) {
      const sibling = remaining[index];
      if (sibling.position !== index) {
        await tx.task.update({
          where: { id: sibling.id },
          data: { position: index },
        });
      }
    }
  });
}
