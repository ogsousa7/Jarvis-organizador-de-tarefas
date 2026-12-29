import { beforeEach, describe, expect, it } from "vitest";
import { createCardSchema } from "@/features/cards/schemas";
import { createCard, getCardById } from "@/features/cards/service";
import { createGoalSchema } from "@/features/goals/schemas";
import { createGoal, getGoalById } from "@/features/goals/service";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { resetTestDatabase } from "@/test/db-helper";
import { createTaskSchema, updateTaskSchema } from "./schemas";
import { createTask, deleteTask, updateTask } from "./service";

describe("tasks domain", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  describe("Zod schemas", () => {
    it("rejeita título vazio, posição inválida e update vazio", () => {
      expect(createTaskSchema.safeParse({ title: "   " }).success).toBe(false);
      expect(
        createTaskSchema.safeParse({ title: "Tarefa", position: -1 }).success,
      ).toBe(false);
      expect(
        createTaskSchema.safeParse({ title: "Tarefa", position: 1.5 }).success,
      ).toBe(false);
      expect(updateTaskSchema.safeParse({}).success).toBe(false);
    });
  });

  describe("service CRUD & reordenação", () => {
    it("cria, atualiza, reordena e remove tarefas de um cartão", async () => {
      const goal = await createGoal(
        createGoalSchema.parse({ title: "Lançar primeiro produto low ticket" }),
      );
      const card = await createCard(
        createCardSchema.parse({
          title: "Montar página de vendas",
          status: "IN_PROGRESS",
          goalId: goal.id,
        }),
      );

      const t1 = await createTask(
        card.id,
        createTaskSchema.parse({ title: "Escrever headline" }),
      );
      const t2 = await createTask(
        card.id,
        createTaskSchema.parse({ title: "Configurar checkout" }),
      );
      const t3 = await createTask(
        card.id,
        createTaskSchema.parse({ title: "Publicar página" }),
      );

      expect([t1.position, t2.position, t3.position]).toEqual([0, 1, 2]);

      // Marca t1 como concluída e move t3 para posição 0
      await updateTask(t1.id, updateTaskSchema.parse({ done: true }));
      await updateTask(
        t3.id,
        updateTaskSchema.parse({ position: 0, title: "Publicar e testar" }),
      );

      const refreshedCard = await getCardById(card.id);
      expect(
        refreshedCard.tasks.map((task) => [task.title, task.position, task.done]),
      ).toEqual([
        ["Publicar e testar", 0, false],
        ["Escrever headline", 1, true],
        ["Configurar checkout", 2, false],
      ]);

      // Progresso do objetivo deve refletir 1/3 = 33%
      const refreshedGoal = await getGoalById(goal.id);
      expect(refreshedGoal.progress.percentage).toBe(33);

      // Remove t1 e verifica reindexação
      await deleteTask(t1.id);
      const afterDelete = await getCardById(card.id);
      expect(afterDelete.tasks.map((task) => [task.title, task.position])).toEqual(
        [
          ["Publicar e testar", 0],
          ["Configurar checkout", 1],
        ],
      );
    });

    it("preserva updatedAt de tarefas cuja posição não mudou ao reordenar ou deletar", async () => {
      const card = await createCard(
        createCardSchema.parse({ title: "Card checklist" }),
      );
      const t1 = await createTask(
        card.id,
        createTaskSchema.parse({ title: "Tarefa 1" }),
      );
      const t2 = await createTask(
        card.id,
        createTaskSchema.parse({ title: "Tarefa 2" }),
      );
      const t3 = await createTask(
        card.id,
        createTaskSchema.parse({ title: "Tarefa 3" }),
      );

      const frozenDate = new Date("2026-01-01T12:00:00.000Z");
      await db.task.update({
        where: { id: t1.id },
        data: { updatedAt: frozenDate },
      });
      const before = await db.task.findUniqueOrThrow({ where: { id: t1.id } });
      expect(before.updatedAt.getTime()).toBe(frozenDate.getTime());

      // Move t3 para posição 1: [t1(0), t3(1), t2(2)] -> t1 não muda de posição
      await updateTask(t3.id, updateTaskSchema.parse({ position: 1 }));
      const afterReorder = await db.task.findUniqueOrThrow({
        where: { id: t1.id },
      });
      expect(afterReorder.updatedAt.getTime()).toBe(before.updatedAt.getTime());

      // Remove t2 (posição 2): t1 continua na posição 0
      await deleteTask(t2.id);
      const afterDelete = await db.task.findUniqueOrThrow({
        where: { id: t1.id },
      });
      expect(afterDelete.updatedAt.getTime()).toBe(before.updatedAt.getTime());
    });

    it("lança NotFoundError ao criar tarefa em cartão inexistente ou editar/remover tarefa inexistente", async () => {
      await expect(
        createTask(
          "card-inexistente",
          createTaskSchema.parse({ title: "Tarefa órfã" }),
        ),
      ).rejects.toBeInstanceOf(NotFoundError);

      await expect(
        updateTask("task-inexistente", updateTaskSchema.parse({ done: true })),
      ).rejects.toBeInstanceOf(NotFoundError);

      await expect(deleteTask("task-inexistente")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });
});
