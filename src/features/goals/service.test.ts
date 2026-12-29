import { beforeEach, describe, expect, it } from "vitest";
import { createCardSchema } from "@/features/cards/schemas";
import { createCard } from "@/features/cards/service";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { resetTestDatabase } from "@/test/db-helper";
import { createGoalSchema, updateGoalSchema } from "./schemas";
import {
  calculateGoalProgress,
  createGoal,
  deleteGoal,
  getGoalById,
  listGoals,
  updateGoal,
} from "./service";

describe("goals domain", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  describe("Zod schemas", () => {
    it("valida título, status e converte targetDate ISO corretamente", () => {
      const valid = createGoalSchema.safeParse({
        title: "Postar 30 vídeos em 60 dias",
        targetDate: "2027-03-01T23:59:59.000Z",
      });
      expect(valid.success).toBe(true);
      if (valid.success) {
        expect(valid.data.status).toBe("ACTIVE");
        expect(valid.data.targetDate).toBeInstanceOf(Date);
      }

      const emptyTitle = createGoalSchema.safeParse({ title: "" });
      expect(emptyTitle.success).toBe(false);

      const invalidStatus = createGoalSchema.safeParse({
        title: "Objetivo",
        status: "INVALIDO",
      });
      expect(invalidStatus.success).toBe(false);

      const dateOnly = createGoalSchema.safeParse({
        title: "Objetivo com YYYY-MM-DD",
        targetDate: "2027-03-01",
      });
      expect(dateOnly.success).toBe(true);
      if (dateOnly.success) {
        expect(dateOnly.data.targetDate?.toISOString()).toBe(
          "2027-03-01T00:00:00.000Z",
        );
      }

      const nullDate = createGoalSchema.safeParse({
        title: "Objetivo sem data",
        targetDate: null,
      });
      expect(nullDate.success).toBe(true);
      if (nullDate.success) {
        expect(nullDate.data.targetDate).toBeNull();
      }

      const invalidDates = [
        "data-invalida",
        "1",
        "foo 2027",
        "2027-02-31",
        "2027-02-31T10:00:00.000Z",
        "2027-13-01",
      ];
      for (const targetDate of invalidDates) {
        const result = createGoalSchema.safeParse({
          title: "Objetivo",
          targetDate,
        });
        expect(result.success).toBe(false);
      }

      const emptyUpdate = updateGoalSchema.safeParse({});
      expect(emptyUpdate.success).toBe(false);
    });
  });

  describe("calculateGoalProgress (regra pura)", () => {
    it("retorna 0% quando não há cartões ligados", () => {
      expect(calculateGoalProgress([])).toEqual({
        totalCards: 0,
        doneCards: 0,
        totalTasks: 0,
        doneTasks: 0,
        percentage: 0,
      });
    });

    it("combina cartões concluídos e progresso proporcional das tarefas dos demais cartões", () => {
      const progress = calculateGoalProgress([
        {
          status: "DONE",
          tasks: [{ done: true }, { done: true }],
        },
        {
          status: "IN_PROGRESS",
          tasks: [{ done: true }, { done: false }],
        },
      ]);

      expect(progress).toEqual({
        totalCards: 2,
        doneCards: 1,
        totalTasks: 4,
        doneTasks: 3,
        percentage: 75,
      });
    });

    it("considera 0% para cartões não concluídos sem tarefas e 100% para cartões DONE", () => {
      const progress = calculateGoalProgress([
        { status: "IDEA", tasks: [] },
        { status: "DONE", tasks: [] },
      ]);

      expect(progress).toEqual({
        totalCards: 2,
        doneCards: 1,
        totalTasks: 0,
        doneTasks: 0,
        percentage: 50,
      });
    });
  });

  describe("service CRUD + progresso no banco", () => {
    it("cria, lista, calcula progresso real com cartões/tarefas, atualiza e remove objetivo", async () => {
      const goal = await createGoal(
        createGoalSchema.parse({
          title: "Concluir Aula 002 de Python",
          description: "Estruturas de dados em Python",
        }),
      );
      expect(goal.progress.percentage).toBe(0);

      await createCard(
        createCardSchema.parse({
          title: "Revisar sets e Counter",
          status: "DONE",
          goalId: goal.id,
          tasks: [
            { title: "Fazer resumo", done: true },
            { title: "Rodar asserts", done: true },
          ],
        }),
      );

      await createCard(
        createCardSchema.parse({
          title: "Estudar deque e tuplas",
          status: "IN_PROGRESS",
          goalId: goal.id,
          tasks: [
            { title: "Implementar fila", done: true },
            { title: "Implementar pilha", done: false },
          ],
        }),
      );

      const detailed = await getGoalById(goal.id);
      expect(detailed.cards).toHaveLength(2);
      expect(detailed.progress).toEqual({
        totalCards: 2,
        doneCards: 1,
        totalTasks: 4,
        doneTasks: 3,
        percentage: 75,
      });

      const updated = await updateGoal(
        goal.id,
        updateGoalSchema.parse({ status: "PAUSED" }),
      );
      expect(updated.status).toBe("PAUSED");

      const goals = await listGoals();
      expect(goals).toHaveLength(1);
      expect(goals[0].progress.percentage).toBe(75);

      await deleteGoal(goal.id);
      expect(await listGoals()).toHaveLength(0);
    });

    it("ao remover um objetivo ligado a cartões, preserva os cartões com goalId null", async () => {
      const goal = await createGoal(
        createGoalSchema.parse({ title: "Objetivo temporário" }),
      );
      const card = await createCard(
        createCardSchema.parse({
          title: "Cartão ligado ao objetivo",
          goalId: goal.id,
        }),
      );

      await deleteGoal(goal.id);

      const refreshedCard = await db.card.findUnique({
        where: { id: card.id },
      });
      expect(refreshedCard).not.toBeNull();
      expect(refreshedCard?.goalId).toBeNull();
    });

    it("lança NotFoundError para objetivo inexistente", async () => {
      await expect(getGoalById("goal-inexistente")).rejects.toBeInstanceOf(
        NotFoundError,
      );
      await expect(
        updateGoal(
          "goal-inexistente",
          updateGoalSchema.parse({ title: "Novo título" }),
        ),
      ).rejects.toBeInstanceOf(NotFoundError);
      await expect(deleteGoal("goal-inexistente")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });
});
