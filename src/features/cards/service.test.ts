import { beforeEach, describe, expect, it } from "vitest";
import { createCategorySchema } from "@/features/categories/schemas";
import { createCategory } from "@/features/categories/service";
import { createGoalSchema } from "@/features/goals/schemas";
import { createGoal } from "@/features/goals/service";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { resetTestDatabase } from "@/test/db-helper";
import {
  cardFiltersSchema,
  createCardSchema,
  normalizeTagNames,
  updateCardSchema,
} from "./schemas";
import {
  createCard,
  deleteCard,
  getCardById,
  listCards,
  updateCard,
} from "./service";

describe("cards domain", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  describe("Zod schemas & helpers", () => {
    it("normaliza e remove duplicatas nas tags", () => {
      expect(normalizeTagNames([" Python ", "python", "IA", "ia "])).toEqual([
        "python",
        "ia",
      ]);
    });

    it("valida campos obrigatórios e rejeita valores inválidos", () => {
      expect(createCardSchema.safeParse({ title: "" }).success).toBe(false);
      expect(
        createCardSchema.safeParse({ title: "Card", status: "INVALID" })
          .success,
      ).toBe(false);
      expect(
        createCardSchema.safeParse({ title: "Card", priority: "URGENT" })
          .success,
      ).toBe(false);
      expect(
        createCardSchema.safeParse({ title: "Card", position: -1 }).success,
      ).toBe(false);
      expect(updateCardSchema.safeParse({}).success).toBe(false);
      expect(cardFiltersSchema.safeParse({ status: "WRONG" }).success).toBe(
        false,
      );
      expect(
        cardFiltersSchema.safeParse({ search: "a".repeat(201) }).success,
      ).toBe(false);
    });
  });

  describe("service CRUD, tags, filtros, movimentação e cascata", () => {
    it("cria cartões com tags automáticas reutilizáveis e calcula posição automaticamente", async () => {
      const first = await createCard(
        createCardSchema.parse({
          title: "Primeira ideia",
          tags: ["Python", " python ", "Automação"],
        }),
      );
      const second = await createCard(
        createCardSchema.parse({
          title: "Segunda ideia",
          tags: ["PYTHON", "IA"],
        }),
      );

      expect(first.position).toBe(0);
      expect(second.position).toBe(1);
      expect(first.tags.map((t) => t.name)).toEqual(["automação", "python"]);
      expect(second.tags.map((t) => t.name)).toEqual(["ia", "python"]);

      const allTags = await db.tag.findMany();
      expect(allTags).toHaveLength(3);
    });

    it("filtra cartões por search (sem acento/caixa), categoryId, goalId, tag e status", async () => {
      const videoCategory = await createCategory(
        createCategorySchema.parse({
          name: "Conteúdo/Vídeo",
          color: "#8B5CF6",
        }),
      );
      const studyCategory = await createCategory(
        createCategorySchema.parse({
          name: "Estudos",
          color: "#3B82F6",
        }),
      );
      const goal = await createGoal(
        createGoalSchema.parse({ title: "Postar 30 vídeos em 60 dias" }),
      );

      await createCard(
        createCardSchema.parse({
          title: "Roteiro de vídeo sobre JARVIS",
          description: "Mostrar a arquitetura do segundo cérebro",
          status: "IN_PROGRESS",
          categoryId: videoCategory.id,
          goalId: goal.id,
          tags: ["reels", "jarvis"],
        }),
      );

      await createCard(
        createCardSchema.parse({
          title: "Exercícios de Python",
          description: "Praticar deque e tuplas",
          status: "IDEA",
          categoryId: studyCategory.id,
          tags: ["python"],
        }),
      );

      const bySearch = await listCards(
        cardFiltersSchema.parse({ search: "video" }),
      );
      expect(bySearch).toHaveLength(1);
      expect(bySearch[0].title).toContain("Roteiro");

      const byCategory = await listCards({ categoryId: studyCategory.id });
      expect(byCategory).toHaveLength(1);
      expect(byCategory[0].title).toBe("Exercícios de Python");

      const byGoal = await listCards({ goalId: goal.id });
      expect(byGoal).toHaveLength(1);
      expect(byGoal[0].goalId).toBe(goal.id);

      const byTag = await listCards({ tag: "REELS" });
      expect(byTag).toHaveLength(1);
      expect(byTag[0].title).toContain("Roteiro");

      const byStatus = await listCards({ status: "IN_PROGRESS" });
      expect(byStatus).toHaveLength(1);
      expect(byStatus[0].status).toBe("IN_PROGRESS");

      const combinedNoMatch = await listCards({
        categoryId: videoCategory.id,
        status: "DONE",
      });
      expect(combinedNoMatch).toHaveLength(0);
    });

    it("reordena cartões na mesma coluna e move entre colunas reindexando ambas", async () => {
      const cardA = await createCard(
        createCardSchema.parse({ title: "A", status: "IDEA" }),
      );
      const cardB = await createCard(
        createCardSchema.parse({ title: "B", status: "IDEA" }),
      );
      const cardC = await createCard(
        createCardSchema.parse({ title: "C", status: "IDEA" }),
      );
      const cardD = await createCard(
        createCardSchema.parse({ title: "D", status: "IN_PROGRESS" }),
      );

      // Reordena C para o topo da coluna IDEA: [C, A, B]
      await updateCard(cardC.id, updateCardSchema.parse({ position: 0 }));
      const ideaAfterReorder = await listCards({ status: "IDEA" });
      expect(ideaAfterReorder.map((c) => [c.title, c.position])).toEqual([
        ["C", 0],
        ["A", 1],
        ["B", 2],
      ]);

      // Move A de IDEA para posição 0 de IN_PROGRESS: IDEA=[C(0), B(1)], IN_PROGRESS=[A(0), D(1)]
      const moved = await updateCard(
        cardA.id,
        updateCardSchema.parse({
          status: "IN_PROGRESS",
          position: 0,
          tags: ["em-foco"],
        }),
      );
      expect(moved.status).toBe("IN_PROGRESS");
      expect(moved.position).toBe(0);
      expect(moved.tags.map((t) => t.name)).toEqual(["em-foco"]);

      const ideaAfterMove = await listCards({ status: "IDEA" });
      expect(ideaAfterMove.map((c) => [c.title, c.position])).toEqual([
        ["C", 0],
        ["B", 1],
      ]);

      const inProgressAfterMove = await listCards({ status: "IN_PROGRESS" });
      expect(inProgressAfterMove.map((c) => [c.title, c.position])).toEqual([
        ["A", 0],
        ["D", 1],
      ]);

      expect(cardB.id).toBeTruthy();
      expect(cardD.id).toBeTruthy();
    });

    it("remove tarefas em cascata ao deletar cartão e reindexa a coluna", async () => {
      const first = await createCard(
        createCardSchema.parse({
          title: "Card com tarefas",
          tasks: [
            { title: "Tarefa 1", done: false },
            { title: "Tarefa 2", done: true },
          ],
        }),
      );
      const second = await createCard(
        createCardSchema.parse({ title: "Card seguinte" }),
      );

      expect(await db.task.count({ where: { cardId: first.id } })).toBe(2);

      await deleteCard(first.id);

      expect(await db.task.count({ where: { cardId: first.id } })).toBe(0);
      const remaining = await getCardById(second.id);
      expect(remaining.position).toBe(0);
    });

    it("permite limpar categoryId, goalId e tags no updateCard", async () => {
      const category = await createCategory(
        createCategorySchema.parse({ name: "Negócio", color: "#10B981" }),
      );
      const goal = await createGoal(
        createGoalSchema.parse({ title: "Lançar produto" }),
      );
      const card = await createCard(
        createCardSchema.parse({
          title: "Card completo",
          categoryId: category.id,
          goalId: goal.id,
          tags: ["lancamento", "produto"],
        }),
      );

      expect(card.categoryId).toBe(category.id);
      expect(card.goalId).toBe(goal.id);
      expect(card.tags).toHaveLength(2);

      const cleared = await updateCard(
        card.id,
        updateCardSchema.parse({
          categoryId: null,
          goalId: null,
          tags: [],
        }),
      );

      expect(cleared.categoryId).toBeNull();
      expect(cleared.goalId).toBeNull();
      expect(cleared.tags).toEqual([]);
    });

    it("preserva updatedAt de cartões cuja posição não mudou ao reordenar ou deletar", async () => {
      const cardA = await createCard(
        createCardSchema.parse({ title: "A", status: "IDEA" }),
      );
      const cardB = await createCard(
        createCardSchema.parse({ title: "B", status: "IDEA" }),
      );
      const cardC = await createCard(
        createCardSchema.parse({ title: "C", status: "IDEA" }),
      );

      const frozenDate = new Date("2026-01-01T12:00:00.000Z");
      await db.card.update({
        where: { id: cardA.id },
        data: { updatedAt: frozenDate },
      });
      const beforeReorder = await getCardById(cardA.id);
      expect(beforeReorder.updatedAt.getTime()).toBe(frozenDate.getTime());

      // Reordena C para posição 1: [A(0), C(1), B(2)] -> A continua na posição 0
      await updateCard(cardC.id, updateCardSchema.parse({ position: 1 }));
      const afterReorder = await getCardById(cardA.id);
      expect(afterReorder.position).toBe(0);
      expect(afterReorder.updatedAt.getTime()).toBe(
        beforeReorder.updatedAt.getTime(),
      );

      // Deleta B (posição 2): A(0) e C(1) não mudam de posição
      await deleteCard(cardB.id);
      const afterDelete = await getCardById(cardA.id);
      expect(afterDelete.updatedAt.getTime()).toBe(
        beforeReorder.updatedAt.getTime(),
      );
    });

    it("lança NotFoundError para cartão, categoria ou objetivo inexistente", async () => {
      await expect(getCardById("card-inexistente")).rejects.toBeInstanceOf(
        NotFoundError,
      );
      await expect(
        updateCard(
          "card-inexistente",
          updateCardSchema.parse({ title: "Teste" }),
        ),
      ).rejects.toBeInstanceOf(NotFoundError);
      await expect(deleteCard("card-inexistente")).rejects.toBeInstanceOf(
        NotFoundError,
      );
      await expect(
        createCard(
          createCardSchema.parse({
            title: "Card",
            categoryId: "cat-inexistente",
          }),
        ),
      ).rejects.toBeInstanceOf(NotFoundError);
      await expect(
        createCard(
          createCardSchema.parse({
            title: "Card",
            goalId: "goal-inexistente",
          }),
        ),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});
