import { beforeEach, describe, expect, it } from "vitest";
import { createCardSchema } from "@/features/cards/schemas";
import { createCard, deleteCard } from "@/features/cards/service";
import { NotFoundError } from "@/lib/errors";
import { resetTestDatabase } from "@/test/db-helper";
import { createFocusSessionSchema, updateFocusSessionSchema } from "./schemas";
import {
  calculateFocusStats,
  createFocusSession,
  deleteFocusSession,
  getFocusStats,
  listFocusSessions,
  updateFocusSession,
} from "./service";

describe("focus domain", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  describe("Zod schemas", () => {
    it("aplica defaults de Pomodoro de 30 minutos e valida campos corretamente", () => {
      const parsed = createFocusSessionSchema.safeParse({
        completedMinutes: 30,
      });

      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.mode).toBe("FOCUS");
        expect(parsed.data.plannedMinutes).toBe(30);
        expect(parsed.data.completedMinutes).toBe(30);
        expect(parsed.data.status).toBe("COMPLETED");
        expect(parsed.data.notes).toBe("");
        expect(parsed.data.cardId).toBeNull();
      }
    });

    it("rejeita valores fora dos limites, modos inválidos e datas malformadas", () => {
      expect(
        createFocusSessionSchema.safeParse({
          completedMinutes: -1,
        }).success,
      ).toBe(false);

      expect(
        createFocusSessionSchema.safeParse({
          plannedMinutes: 0,
          completedMinutes: 0,
        }).success,
      ).toBe(false);

      expect(
        createFocusSessionSchema.safeParse({
          plannedMinutes: 181,
          completedMinutes: 30,
        }).success,
      ).toBe(false);

      expect(
        createFocusSessionSchema.safeParse({
          mode: "DEEP_WORK",
          completedMinutes: 30,
        }).success,
      ).toBe(false);

      expect(
        createFocusSessionSchema.safeParse({
          status: "RUNNING",
          completedMinutes: 10,
        }).success,
      ).toBe(false);

      expect(
        createFocusSessionSchema.safeParse({
          completedMinutes: 30,
          notes: "a".repeat(501),
        }).success,
      ).toBe(false);

      expect(
        createFocusSessionSchema.safeParse({
          completedMinutes: 30,
          startedAt: "data-invalida",
        }).success,
      ).toBe(false);

      expect(updateFocusSessionSchema.safeParse({}).success).toBe(false);
    });
  });

  describe("calculateFocusStats (regra pura + fuso America/Sao_Paulo)", () => {
    it("ignora sessões CANCELLED, SHORT_BREAK e LONG_BREAK na telemetria de foco", () => {
      const now = new Date("2026-05-10T15:00:00.000Z");

      const stats = calculateFocusStats(
        [
          {
            mode: "FOCUS",
            status: "COMPLETED",
            completedMinutes: 30,
            startedAt: "2026-05-10T12:00:00.000Z",
          },
          {
            mode: "FOCUS",
            status: "CANCELLED",
            completedMinutes: 12,
            startedAt: "2026-05-10T13:00:00.000Z",
          },
          {
            mode: "SHORT_BREAK",
            status: "COMPLETED",
            completedMinutes: 5,
            startedAt: "2026-05-10T13:30:00.000Z",
          },
          {
            mode: "LONG_BREAK",
            status: "COMPLETED",
            completedMinutes: 15,
            startedAt: "2026-05-10T14:00:00.000Z",
          },
        ],
        now,
      );

      expect(stats).toEqual({
        completedFocusSessions: 1,
        totalFocusMinutes: 30,
        focusSessionsThisWeek: 1,
        focusMinutesThisWeek: 30,
        currentStreakDays: 1,
      });
    });

    it("calcula streak corretamente na virada de dia UTC usando America/Sao_Paulo", () => {
      // 2026-05-10T01:30:00Z = 2026-05-09 22:30 BRT
      const now = new Date("2026-05-10T01:30:00.000Z");

      const stats = calculateFocusStats(
        [
          // 2026-05-09 21:30 BRT (mesmo dia de `now` no Brasil)
          {
            mode: "FOCUS",
            status: "COMPLETED",
            completedMinutes: 30,
            startedAt: "2026-05-10T00:30:00.000Z",
          },
          // 2026-05-08 20:00 BRT (ontem no Brasil)
          {
            mode: "FOCUS",
            status: "COMPLETED",
            completedMinutes: 25,
            startedAt: "2026-05-08T23:00:00.000Z",
          },
          // 2026-05-07 15:00 BRT (anteontem no Brasil)
          {
            mode: "FOCUS",
            status: "COMPLETED",
            completedMinutes: 30,
            startedAt: "2026-05-07T18:00:00.000Z",
          },
          // Sessão antiga (fora da janela de 7 dias e com gap no streak)
          {
            mode: "FOCUS",
            status: "COMPLETED",
            completedMinutes: 45,
            startedAt: "2026-04-20T18:00:00.000Z",
          },
        ],
        now,
      );

      expect(stats).toEqual({
        completedFocusSessions: 4,
        totalFocusMinutes: 130,
        focusSessionsThisWeek: 3,
        focusMinutesThisWeek: 85,
        currentStreakDays: 3,
      });
    });

    it("mantém o streak ativo se houve foco ontem mesmo sem bloco hoje ainda", () => {
      const now = new Date("2026-05-10T12:00:00.000Z"); // 09:00 BRT

      const stats = calculateFocusStats(
        [
          {
            mode: "FOCUS",
            status: "COMPLETED",
            completedMinutes: 30,
            startedAt: "2026-05-09T18:00:00.000Z",
          },
          {
            mode: "FOCUS",
            status: "COMPLETED",
            completedMinutes: 30,
            startedAt: "2026-05-08T18:00:00.000Z",
          },
        ],
        now,
      );

      expect(stats.currentStreakDays).toBe(2);
    });
  });

  describe("service CRUD no banco", () => {
    it("cria, lista ordenado por startedAt desc com resumo do cartão, atualiza e remove sessão", async () => {
      const card = await createCard(
        createCardSchema.parse({
          title: "Estudar filas e deque em Python",
          status: "IN_PROGRESS",
        }),
      );

      const older = await createFocusSession(
        createFocusSessionSchema.parse({
          cardId: card.id,
          mode: "FOCUS",
          plannedMinutes: 30,
          completedMinutes: 30,
          notes: "Primeira bateria de exercícios",
          startedAt: "2026-05-09T14:00:00.000Z",
        }),
      );

      const newer = await createFocusSession(
        createFocusSessionSchema.parse({
          mode: "SHORT_BREAK",
          plannedMinutes: 5,
          completedMinutes: 5,
          startedAt: "2026-05-09T14:35:00.000Z",
        }),
      );

      const listed = await listFocusSessions();
      expect(listed).toHaveLength(2);
      expect(listed[0].id).toBe(newer.id);
      expect(listed[1].id).toBe(older.id);
      expect(listed[1].card).toEqual({
        id: card.id,
        title: "Estudar filas e deque em Python",
        status: "IN_PROGRESS",
      });

      const updated = await updateFocusSession(
        older.id,
        updateFocusSessionSchema.parse({
          notes: "Exercícios concluídos com assert",
          completedMinutes: 28,
        }),
      );
      expect(updated.notes).toBe("Exercícios concluídos com assert");
      expect(updated.completedMinutes).toBe(28);

      await deleteFocusSession(older.id);
      const afterDelete = await listFocusSessions();
      expect(afterDelete).toHaveLength(1);
      expect(afterDelete[0].id).toBe(newer.id);
    });

    it("lança NotFoundError ao vincular cartão inexistente ou alterar/excluir sessão inexistente", async () => {
      await expect(
        createFocusSession(
          createFocusSessionSchema.parse({
            cardId: "card-inexistente",
            completedMinutes: 30,
          }),
        ),
      ).rejects.toBeInstanceOf(NotFoundError);

      await expect(
        updateFocusSession(
          "sessao-inexistente",
          updateFocusSessionSchema.parse({ notes: "Teste" }),
        ),
      ).rejects.toBeInstanceOf(NotFoundError);

      await expect(
        deleteFocusSession("sessao-inexistente"),
      ).rejects.toBeInstanceOf(NotFoundError);
    });

    it("preserva o histórico com cardId null (onDelete: SetNull) ao excluir cartão vinculado", async () => {
      const card = await createCard(
        createCardSchema.parse({
          title: "Cartão temporário de estudo",
          status: "IN_PROGRESS",
        }),
      );

      const session = await createFocusSession(
        createFocusSessionSchema.parse({
          cardId: card.id,
          mode: "FOCUS",
          plannedMinutes: 30,
          completedMinutes: 30,
          notes: "Sessão que deve sobreviver à exclusão do cartão",
        }),
      );

      expect(session.cardId).toBe(card.id);
      await deleteCard(card.id);

      const sessions = await listFocusSessions();
      expect(sessions).toHaveLength(1);
      expect(sessions[0].id).toBe(session.id);
      expect(sessions[0].cardId).toBeNull();
      expect(sessions[0].card).toBeNull();
      expect(sessions[0].notes).toBe(
        "Sessão que deve sobreviver à exclusão do cartão",
      );
    });

    it("define completedAt como null para CANCELLED e preenchido para COMPLETED", async () => {
      const cancelled = await createFocusSession(
        createFocusSessionSchema.parse({
          mode: "FOCUS",
          plannedMinutes: 30,
          completedMinutes: 10,
          status: "CANCELLED",
        }),
      );
      expect(cancelled.completedAt).toBeNull();

      const startedIso = "2026-05-09T14:00:00.000Z";
      const completed = await createFocusSession(
        createFocusSessionSchema.parse({
          mode: "FOCUS",
          plannedMinutes: 30,
          completedMinutes: 25,
          status: "COMPLETED",
          startedAt: startedIso,
        }),
      );
      expect(completed.completedAt).toBeInstanceOf(Date);
      expect(completed.completedAt?.toISOString()).toBe(
        "2026-05-09T14:25:00.000Z",
      );
    });

    it("calcula getFocusStats sem truncamento mesmo quando listFocusSessions usa limit pequeno", async () => {
      const now = new Date("2026-05-10T15:00:00.000Z");

      await createFocusSession(
        createFocusSessionSchema.parse({
          mode: "FOCUS",
          completedMinutes: 30,
          startedAt: "2026-05-10T12:00:00.000Z",
        }),
      );
      await createFocusSession(
        createFocusSessionSchema.parse({
          mode: "FOCUS",
          completedMinutes: 30,
          startedAt: "2026-05-09T12:00:00.000Z",
        }),
      );
      await createFocusSession(
        createFocusSessionSchema.parse({
          mode: "FOCUS",
          completedMinutes: 45,
          startedAt: "2026-05-08T12:00:00.000Z",
        }),
      );
      await createFocusSession(
        createFocusSessionSchema.parse({
          mode: "SHORT_BREAK",
          completedMinutes: 5,
          startedAt: "2026-05-10T12:35:00.000Z",
        }),
      );

      const limitedList = await listFocusSessions(1);
      expect(limitedList).toHaveLength(1);

      const fullStats = await getFocusStats(now);
      expect(fullStats).toEqual({
        completedFocusSessions: 3,
        totalFocusMinutes: 105,
        focusSessionsThisWeek: 3,
        focusMinutesThisWeek: 105,
        currentStreakDays: 3,
      });
    });
  });
});
