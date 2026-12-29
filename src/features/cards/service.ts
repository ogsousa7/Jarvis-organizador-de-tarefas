import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import {
  type CardFilters,
  type CreateCardInput,
  type UpdateCardInput,
  normalizeTagNames,
} from "./schemas";

const cardInclude = {
  category: true,
  goal: true,
  tags: {
    orderBy: { name: "asc" },
  },
  tasks: {
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  },
  aiInsight: true,
} satisfies Prisma.CardInclude;

export type CardWithRelations = Prisma.CardGetPayload<{
  include: typeof cardInclude;
}>;

function normalizeForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function matchesCardSearch(
  card: Pick<CardWithRelations, "title" | "description" | "tags">,
  search: string,
): boolean {
  const needle = normalizeForSearch(search);
  if (normalizeForSearch(card.title).includes(needle)) {
    return true;
  }
  if (normalizeForSearch(card.description).includes(needle)) {
    return true;
  }
  return card.tags.some((tag) => normalizeForSearch(tag.name).includes(needle));
}

function clampPosition(position: number, maxIndex: number): number {
  return Math.max(0, Math.min(position, maxIndex));
}

async function assertReferencesExist(
  tx: Prisma.TransactionClient,
  categoryId: string | null | undefined,
  goalId: string | null | undefined,
): Promise<void> {
  if (categoryId) {
    const category = await tx.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new NotFoundError("Categoria não encontrada");
    }
  }

  if (goalId) {
    const goal = await tx.goal.findUnique({
      where: { id: goalId },
      select: { id: true },
    });
    if (!goal) {
      throw new NotFoundError("Objetivo não encontrado");
    }
  }
}

export async function listCards(
  filters: CardFilters = {},
): Promise<CardWithRelations[]> {
  const where: Prisma.CardWhereInput = {};

  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (filters.goalId) {
    where.goalId = filters.goalId;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.tag) {
    const normalizedTag = filters.tag.trim().toLowerCase();
    where.tags = {
      some: {
        name: normalizedTag,
      },
    };
  }

  const cards = await db.card.findMany({
    where,
    include: cardInclude,
    orderBy: [{ status: "asc" }, { position: "asc" }, { createdAt: "asc" }],
  });

  const { search } = filters;
  if (search) {
    return cards.filter((card) => matchesCardSearch(card, search));
  }

  return cards;
}

export async function getCardById(id: string): Promise<CardWithRelations> {
  const card = await db.card.findUnique({
    where: { id },
    include: cardInclude,
  });

  if (!card) {
    throw new NotFoundError("Cartão não encontrado");
  }

  return card;
}

export async function createCard(
  input: CreateCardInput,
): Promise<CardWithRelations> {
  const normalizedTags = normalizeTagNames(input.tags);

  return db.$transaction(async (tx) => {
    await assertReferencesExist(tx, input.categoryId, input.goalId);

    const siblings = await tx.card.findMany({
      where: { status: input.status },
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
        await tx.card.update({
          where: { id: sibling.id },
          data: { position: nextPosition },
        });
      }
    }

    return tx.card.create({
      data: {
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,
        position: targetPosition,
        categoryId: input.categoryId ?? null,
        goalId: input.goalId ?? null,
        tags:
          normalizedTags.length > 0
            ? {
                connectOrCreate: normalizedTags.map((name) => ({
                  where: { name },
                  create: { name },
                })),
              }
            : undefined,
        tasks:
          input.tasks && input.tasks.length > 0
            ? {
                create: input.tasks.map((task, index) => ({
                  title: task.title,
                  done: task.done,
                  position: index,
                })),
              }
            : undefined,
      },
      include: cardInclude,
    });
  });
}

export async function updateCard(
  id: string,
  input: UpdateCardInput,
): Promise<CardWithRelations> {
  return db.$transaction(async (tx) => {
    const existing = await tx.card.findUnique({
      where: { id },
      select: { id: true, status: true, position: true },
    });

    if (!existing) {
      throw new NotFoundError("Cartão não encontrado");
    }

    await assertReferencesExist(tx, input.categoryId, input.goalId);

    const baseUpdateData: Prisma.CardUncheckedUpdateInput = {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.categoryId !== undefined
        ? { categoryId: input.categoryId }
        : {}),
      ...(input.goalId !== undefined ? { goalId: input.goalId } : {}),
    };

    const tagsUpdate: Prisma.CardUpdateInput["tags"] =
      input.tags !== undefined
        ? {
            set: [],
            connectOrCreate: normalizeTagNames(input.tags).map((name) => ({
              where: { name },
              create: { name },
            })),
          }
        : undefined;

    const targetStatus = input.status ?? existing.status;
    const isMovingColumn = targetStatus !== existing.status;
    const isReorderingSameColumn =
      !isMovingColumn &&
      input.position !== undefined &&
      input.position !== existing.position;

    if (!isMovingColumn && !isReorderingSameColumn) {
      return tx.card.update({
        where: { id },
        data: {
          ...baseUpdateData,
          ...(tagsUpdate ? { tags: tagsUpdate } : {}),
        },
        include: cardInclude,
      });
    }

    if (isMovingColumn) {
      const oldColumnCards = await tx.card.findMany({
        where: { status: existing.status, id: { not: id } },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        select: { id: true, position: true },
      });

      for (let index = 0; index < oldColumnCards.length; index += 1) {
        const sibling = oldColumnCards[index];
        if (sibling.position !== index) {
          await tx.card.update({
            where: { id: sibling.id },
            data: { position: index },
          });
        }
      }

      const destinationCards = await tx.card.findMany({
        where: { status: targetStatus },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        select: { id: true, position: true },
      });

      const targetPosition =
        input.position !== undefined
          ? clampPosition(input.position, destinationCards.length)
          : destinationCards.length;

      const destinationPositionById = new Map(
        destinationCards.map((card) => [card.id, card.position]),
      );
      const orderedIds = destinationCards.map((card) => card.id);
      orderedIds.splice(targetPosition, 0, id);

      for (let index = 0; index < orderedIds.length; index += 1) {
        const cardId = orderedIds[index];
        if (cardId === id) {
          await tx.card.update({
            where: { id },
            data: {
              ...baseUpdateData,
              status: targetStatus,
              position: index,
              ...(tagsUpdate ? { tags: tagsUpdate } : {}),
            },
          });
        } else if (destinationPositionById.get(cardId) !== index) {
          await tx.card.update({
            where: { id: cardId },
            data: { position: index },
          });
        }
      }

      return tx.card.findUniqueOrThrow({
        where: { id },
        include: cardInclude,
      });
    }

    const sameColumnCards = await tx.card.findMany({
      where: { status: existing.status, id: { not: id } },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      select: { id: true, position: true },
    });

    const targetPosition = clampPosition(
      input.position ?? existing.position,
      sameColumnCards.length,
    );

    const sameColumnPositionById = new Map(
      sameColumnCards.map((card) => [card.id, card.position]),
    );
    const orderedIds = sameColumnCards.map((card) => card.id);
    orderedIds.splice(targetPosition, 0, id);

    for (let index = 0; index < orderedIds.length; index += 1) {
      const cardId = orderedIds[index];
      if (cardId === id) {
        await tx.card.update({
          where: { id },
          data: {
            ...baseUpdateData,
            position: index,
            ...(tagsUpdate ? { tags: tagsUpdate } : {}),
          },
        });
      } else if (sameColumnPositionById.get(cardId) !== index) {
        await tx.card.update({
          where: { id: cardId },
          data: { position: index },
        });
      }
    }

    return tx.card.findUniqueOrThrow({
      where: { id },
      include: cardInclude,
    });
  });
}

export async function deleteCard(id: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const existing = await tx.card.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!existing) {
      throw new NotFoundError("Cartão não encontrado");
    }

    await tx.card.delete({ where: { id } });

    const remaining = await tx.card.findMany({
      where: { status: existing.status },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      select: { id: true, position: true },
    });

    for (let index = 0; index < remaining.length; index += 1) {
      const sibling = remaining[index];
      if (sibling.position !== index) {
        await tx.card.update({
          where: { id: sibling.id },
          data: { position: index },
        });
      }
    }
  });
}
