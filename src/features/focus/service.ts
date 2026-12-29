import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type {
  CreateFocusSessionInput,
  UpdateFocusSessionInput,
} from "./schemas";
import {
  calculateFocusStats,
  toBrazilDayKey,
  type FocusStatSessionInput,
  type FocusStats,
} from "./stats";

export {
  calculateFocusStats,
  toBrazilDayKey,
  type FocusStatSessionInput,
  type FocusStats,
};

const focusSessionInclude = {
  card: {
    select: {
      id: true,
      title: true,
      status: true,
    },
  },
} satisfies Prisma.FocusSessionInclude;

export type FocusSessionWithCard = Prisma.FocusSessionGetPayload<{
  include: typeof focusSessionInclude;
}>;

async function assertCardExists(cardId: string): Promise<void> {
  const card = await db.card.findUnique({
    where: { id: cardId },
    select: { id: true },
  });

  if (!card) {
    throw new NotFoundError("Cartão não encontrado");
  }
}

export async function listFocusSessions(
  limit = 50,
): Promise<FocusSessionWithCard[]> {
  const safeLimit = Number.isFinite(limit)
    ? Math.max(1, Math.min(500, Math.floor(limit)))
    : 50;

  return db.focusSession.findMany({
    include: focusSessionInclude,
    orderBy: [{ startedAt: "desc" }, { createdAt: "desc" }],
    take: safeLimit,
  });
}

export async function getFocusStats(
  now: Date = new Date(),
): Promise<FocusStats> {
  const completedFocusSessions = await db.focusSession.findMany({
    where: {
      mode: "FOCUS",
      status: "COMPLETED",
    },
    select: {
      mode: true,
      status: true,
      completedMinutes: true,
      startedAt: true,
    },
  });

  return calculateFocusStats(completedFocusSessions, now);
}

export async function createFocusSession(
  input: CreateFocusSessionInput,
): Promise<FocusSessionWithCard> {
  if (input.cardId) {
    await assertCardExists(input.cardId);
  }

  const startedAt = input.startedAt ?? new Date();
  const completedAt =
    input.completedAt !== undefined
      ? input.completedAt
      : input.status === "COMPLETED"
        ? input.startedAt
          ? new Date(startedAt.getTime() + input.completedMinutes * 60_000)
          : new Date()
        : null;

  return db.focusSession.create({
    data: {
      cardId: input.cardId ?? null,
      mode: input.mode,
      plannedMinutes: input.plannedMinutes,
      completedMinutes: input.completedMinutes,
      status: input.status,
      notes: input.notes,
      startedAt,
      completedAt,
    },
    include: focusSessionInclude,
  });
}

export async function updateFocusSession(
  id: string,
  input: UpdateFocusSessionInput,
): Promise<FocusSessionWithCard> {
  const existing = await db.focusSession.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError("Sessão de foco não encontrada");
  }

  if (input.cardId) {
    await assertCardExists(input.cardId);
  }

  return db.focusSession.update({
    where: { id },
    data: {
      ...(input.cardId !== undefined ? { cardId: input.cardId } : {}),
      ...(input.mode !== undefined ? { mode: input.mode } : {}),
      ...(input.plannedMinutes !== undefined
        ? { plannedMinutes: input.plannedMinutes }
        : {}),
      ...(input.completedMinutes !== undefined
        ? { completedMinutes: input.completedMinutes }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      ...(input.startedAt !== undefined ? { startedAt: input.startedAt } : {}),
      ...(input.completedAt !== undefined
        ? { completedAt: input.completedAt }
        : {}),
    },
    include: focusSessionInclude,
  });
}

export async function deleteFocusSession(id: string): Promise<void> {
  const existing = await db.focusSession.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError("Sessão de foco não encontrada");
  }

  await db.focusSession.delete({
    where: { id },
  });
}
