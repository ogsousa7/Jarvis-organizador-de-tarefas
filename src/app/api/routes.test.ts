import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetTestDatabase } from "@/test/db-helper";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    connection: vi.fn().mockResolvedValue(undefined),
  };
});

import {
  GET as getCategories,
  POST as postCategory,
} from "./categories/route";
import {
  DELETE as deleteCategoryRoute,
  GET as getCategoryRoute,
  PATCH as patchCategoryRoute,
} from "./categories/[id]/route";
import { GET as getGoals, POST as postGoal } from "./goals/route";
import {
  DELETE as deleteGoalRoute,
  GET as getGoalRoute,
  PATCH as patchGoalRoute,
} from "./goals/[id]/route";
import { GET as getCards, POST as postCard } from "./cards/route";
import {
  DELETE as deleteCardRoute,
  GET as getCardRoute,
  PATCH as patchCardRoute,
} from "./cards/[id]/route";
import { POST as postCardTask } from "./cards/[id]/tasks/route";
import {
  DELETE as deleteTaskRoute,
  PATCH as patchTaskRoute,
} from "./tasks/[id]/route";
import { POST as postAiOrganize } from "./ai/organize/route";
import { GET as getAiStatus } from "./ai/status/route";

function jsonRequest(url: string, method: string, body?: unknown): Request {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("API Route Handlers", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("executa fluxo completo HTTP: categories, goals, cards e tasks com status 200/201/204", async () => {
    // 1. Category POST (201) + GET (200) + PATCH (200)
    const catRes = await postCategory(
      jsonRequest("http://localhost/api/categories", "POST", {
        name: "Estudos",
        color: "#3B82F6",
      }),
    );
    expect(catRes.status).toBe(201);
    const category = (await catRes.json()) as { id: string; slug: string };
    expect(category.slug).toBe("estudos");

    const catListRes = await getCategories();
    expect(catListRes.status).toBe(200);
    expect(((await catListRes.json()) as unknown[]).length).toBe(1);

    const catGetRes = await getCategoryRoute(
      new Request(`http://localhost/api/categories/${category.id}`),
      { params: Promise.resolve({ id: category.id }) },
    );
    expect(catGetRes.status).toBe(200);

    const catPatchRes = await patchCategoryRoute(
      jsonRequest(`http://localhost/api/categories/${category.id}`, "PATCH", {
        color: "#10B981",
      }),
      { params: Promise.resolve({ id: category.id }) },
    );
    expect(catPatchRes.status).toBe(200);

    // 2. Goal POST (201) + GET list (200) + GET by id (200) + PATCH (200)
    const goalRes = await postGoal(
      jsonRequest("http://localhost/api/goals", "POST", {
        title: "Concluir Aula 002 de Python",
      }),
    );
    expect(goalRes.status).toBe(201);
    const goal = (await goalRes.json()) as { id: string };

    const goalListRes = await getGoals();
    expect(goalListRes.status).toBe(200);

    const goalPatchRes = await patchGoalRoute(
      jsonRequest(`http://localhost/api/goals/${goal.id}`, "PATCH", {
        description: "Sets, Counter, defaultdict e deque",
      }),
      { params: Promise.resolve({ id: goal.id }) },
    );
    expect(goalPatchRes.status).toBe(200);

    // 3. Card POST (201) + GET filtered (200) + GET by id (200) + PATCH (200)
    const cardRes = await postCard(
      jsonRequest("http://localhost/api/cards", "POST", {
        title: "Estudar collections.deque",
        categoryId: category.id,
        goalId: goal.id,
        tags: ["Python", "Estruturas"],
      }),
    );
    expect(cardRes.status).toBe(201);
    const card = (await cardRes.json()) as { id: string };

    const filteredCardsRes = await getCards(
      new NextRequest(
        `http://localhost/api/cards?search=deque&categoryId=${category.id}&goalId=${goal.id}&tag=python&status=IDEA`,
      ),
    );
    expect(filteredCardsRes.status).toBe(200);
    const filteredCards = (await filteredCardsRes.json()) as Array<{
      id: string;
    }>;
    expect(filteredCards).toHaveLength(1);
    expect(filteredCards[0].id).toBe(card.id);

    const cardGetRes = await getCardRoute(
      new Request(`http://localhost/api/cards/${card.id}`),
      { params: Promise.resolve({ id: card.id }) },
    );
    expect(cardGetRes.status).toBe(200);

    const cardPatchRes = await patchCardRoute(
      jsonRequest(`http://localhost/api/cards/${card.id}`, "PATCH", {
        status: "IN_PROGRESS",
      }),
      { params: Promise.resolve({ id: card.id }) },
    );
    expect(cardPatchRes.status).toBe(200);

    // 4. Task POST (201) + PATCH (200) + Goal progress (100%) + Task DELETE (204)
    const taskRes = await postCardTask(
      jsonRequest(`http://localhost/api/cards/${card.id}/tasks`, "POST", {
        title: "Resolver exercício prático",
      }),
      { params: Promise.resolve({ id: card.id }) },
    );
    expect(taskRes.status).toBe(201);
    const task = (await taskRes.json()) as { id: string };

    const taskPatchRes = await patchTaskRoute(
      jsonRequest(`http://localhost/api/tasks/${task.id}`, "PATCH", {
        done: true,
      }),
      { params: Promise.resolve({ id: task.id }) },
    );
    expect(taskPatchRes.status).toBe(200);

    const goalDetailRes = await getGoalRoute(
      new Request(`http://localhost/api/goals/${goal.id}`),
      { params: Promise.resolve({ id: goal.id }) },
    );
    expect(goalDetailRes.status).toBe(200);
    const goalDetail = (await goalDetailRes.json()) as {
      progress: { percentage: number };
    };
    expect(goalDetail.progress.percentage).toBe(100);

    const taskDeleteRes = await deleteTaskRoute(
      new Request(`http://localhost/api/tasks/${task.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: task.id }) },
    );
    expect(taskDeleteRes.status).toBe(204);

    // 5. Card DELETE (204), Goal DELETE (204), Category DELETE (204)
    expect(
      (
        await deleteCardRoute(
          new Request(`http://localhost/api/cards/${card.id}`, {
            method: "DELETE",
          }),
          { params: Promise.resolve({ id: card.id }) },
        )
      ).status,
    ).toBe(204);

    expect(
      (
        await deleteGoalRoute(
          new Request(`http://localhost/api/goals/${goal.id}`, {
            method: "DELETE",
          }),
          { params: Promise.resolve({ id: goal.id }) },
        )
      ).status,
    ).toBe(204);

    expect(
      (
        await deleteCategoryRoute(
          new Request(`http://localhost/api/categories/${category.id}`, {
            method: "DELETE",
          }),
          { params: Promise.resolve({ id: category.id }) },
        )
      ).status,
    ).toBe(204);
  });

  it("retorna 400 para validação Zod / JSON malformado e 404 para IDs inexistentes", async () => {
    const invalidZod = await postCard(
      jsonRequest("http://localhost/api/cards", "POST", { title: "" }),
    );
    expect(invalidZod.status).toBe(400);
    const invalidZodBody = (await invalidZod.json()) as {
      error: string;
      details: unknown[];
    };
    expect(invalidZodBody.error).toBe("Dados inválidos");
    expect(Array.isArray(invalidZodBody.details)).toBe(true);

    const invalidJson = await postGoal(
      new Request("http://localhost/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{json-quebrado",
      }),
    );
    expect(invalidJson.status).toBe(400);

    const invalidFilter = await getCards(
      new NextRequest("http://localhost/api/cards?status=NAO_EXISTE"),
    );
    expect(invalidFilter.status).toBe(400);

    const notFoundCategory = await getCategoryRoute(
      new Request("http://localhost/api/categories/inexistente"),
      { params: Promise.resolve({ id: "inexistente" }) },
    );
    expect(notFoundCategory.status).toBe(404);
    expect(await notFoundCategory.json()).toEqual({
      error: "Categoria não encontrada",
    });

    const notFoundCard = await getCardRoute(
      new Request("http://localhost/api/cards/inexistente"),
      { params: Promise.resolve({ id: "inexistente" }) },
    );
    expect(notFoundCard.status).toBe(404);
    expect(await notFoundCard.json()).toEqual({
      error: "Cartão não encontrado",
    });

    const notFoundGoal = await getGoalRoute(
      new Request("http://localhost/api/goals/inexistente"),
      { params: Promise.resolve({ id: "inexistente" }) },
    );
    expect(notFoundGoal.status).toBe(404);
    expect(await notFoundGoal.json()).toEqual({
      error: "Objetivo não encontrado",
    });
  });

  it("serializa aiInsight.suggestedSteps em GET /api/cards, GET /api/cards/[id] e PATCH /api/cards/[id]", async () => {
    const statusRes = await getAiStatus();
    expect(statusRes.status).toBe(200);

    const organizeRes = await postAiOrganize(
      jsonRequest("http://localhost/api/ai/organize", "POST", {
        rawText:
          "Gravar vídeo curto no TikTok mostrando o JARVIS organizando tarefas",
      }),
    );
    expect(organizeRes.status).toBe(201);
    const organized = (await organizeRes.json()) as {
      card: { id: string; aiInsight: { suggestedSteps: string[] } | null };
    };
    expect(Array.isArray(organized.card.aiInsight?.suggestedSteps)).toBe(true);

    const listRes = await getCards(new NextRequest("http://localhost/api/cards"));
    expect(listRes.status).toBe(200);
    const listed = (await listRes.json()) as Array<{
      id: string;
      aiInsight: Record<string, unknown> | null;
    }>;
    expect(listed).toHaveLength(1);
    expect(Array.isArray(listed[0].aiInsight?.suggestedSteps)).toBe(true);
    expect(listed[0].aiInsight?.suggestedStepsJson).toBeUndefined();

    const getRes = await getCardRoute(
      new Request(`http://localhost/api/cards/${organized.card.id}`),
      { params: Promise.resolve({ id: organized.card.id }) },
    );
    expect(getRes.status).toBe(200);
    const fetched = (await getRes.json()) as {
      aiInsight: Record<string, unknown> | null;
    };
    expect(Array.isArray(fetched.aiInsight?.suggestedSteps)).toBe(true);
    expect(fetched.aiInsight?.suggestedStepsJson).toBeUndefined();

    const patchRes = await patchCardRoute(
      jsonRequest(`http://localhost/api/cards/${organized.card.id}`, "PATCH", {
        status: "VALIDATING",
        position: 0,
      }),
      { params: Promise.resolve({ id: organized.card.id }) },
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      status: string;
      aiInsight: Record<string, unknown> | null;
    };
    expect(patched.status).toBe("VALIDATING");
    expect(Array.isArray(patched.aiInsight?.suggestedSteps)).toBe(true);
    expect(patched.aiInsight?.suggestedStepsJson).toBeUndefined();
  });
});
