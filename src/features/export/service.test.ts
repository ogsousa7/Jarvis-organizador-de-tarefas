import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createCardSchema } from "@/features/cards/schemas";
import { createCard } from "@/features/cards/service";
import { createCategorySchema } from "@/features/categories/schemas";
import { createCategory } from "@/features/categories/service";
import { createFocusSessionSchema } from "@/features/focus/schemas";
import { createFocusSession } from "@/features/focus/service";
import { createGoalSchema } from "@/features/goals/schemas";
import { createGoal } from "@/features/goals/service";
import { db } from "@/lib/db";
import { resetTestDatabase } from "@/test/db-helper";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    connection: vi.fn().mockResolvedValue(undefined),
  };
});

import { GET as getExportRoute } from "@/app/api/export/route";
import {
  buildCardsCsvExport,
  buildJsonExport,
  escapeCsvCell,
  type JarvisJsonExport,
} from "./service";

describe("export domain", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  describe("escapeCsvCell", () => {
    it("escapa vírgulas, aspas duplas e quebras de linha seguindo RFC 4180", () => {
      expect(escapeCsvCell('Ideia "top", com vírgula')).toBe(
        '"Ideia ""top"", com vírgula"',
      );
      expect(escapeCsvCell("Linha 1\nLinha 2")).toBe('"Linha 1\nLinha 2"');
      expect(escapeCsvCell(null)).toBe("");
    });

    it("neutraliza payloads de CSV Formula Injection diretos e com bypass por espaços/quebras de linha", () => {
      expect(escapeCsvCell("=CMD|'/C calc'!A0")).toBe("'=CMD|'/C calc'!A0");
      expect(escapeCsvCell("+SUM(A1:A10)")).toBe("'+SUM(A1:A10)");
      expect(escapeCsvCell("-2+3")).toBe("'-2+3");
      expect(escapeCsvCell('@HYPERLINK("http://evil")')).toBe(
        '"\'@HYPERLINK(""http://evil"")"',
      );
      expect(escapeCsvCell("\t=1+1")).toBe("'\t=1+1");
      expect(escapeCsvCell("\r=1+1")).toBe('"\'\r=1+1"');

      // Bypass com espaços e quebras de linha à esquerda
      expect(escapeCsvCell(" =CMD|'/C calc'!A0")).toBe("' =CMD|'/C calc'!A0");
      expect(escapeCsvCell("  +SUM(A1:A10)")).toBe("'  +SUM(A1:A10)");
      expect(escapeCsvCell("\n=1+1")).toBe('"\'\n=1+1"');
      expect(escapeCsvCell("   -10+20")).toBe("'   -10+20");
      expect(escapeCsvCell('  @HYPERLINK("http://evil")')).toBe(
        '"\'  @HYPERLINK(""http://evil"")"',
      );
    });
  });

  describe("buildJsonExport", () => {
    it("retorna snapshot completo com categorias, objetivos, cartões, AI insight e sessões de foco", async () => {
      const category = await createCategory(
        createCategorySchema.parse({
          name: "Engenharia de Dados",
          color: "#38BDF8",
        }),
      );

      const goal = await createGoal(
        createGoalSchema.parse({
          title: "Dominar Python e SQL",
          description: "Base sólida do Tech Career 2027",
        }),
      );

      const card = await createCard(
        createCardSchema.parse({
          title: "Criar pipeline ETL com Pandas",
          description: "Extrair CSV do JARVIS e analisar métricas de foco",
          status: "IN_PROGRESS",
          priority: "HIGH",
          categoryId: category.id,
          goalId: goal.id,
          tags: ["python", "dados"],
          tasks: [
            { title: "Exportar CSV", done: true },
            { title: "Ler no Pandas", done: false },
          ],
        }),
      );

      await db.cardAiInsight.create({
        data: {
          cardId: card.id,
          summary: "Projeto prático alinhado ao foco em dados.",
          effort: 3,
          cost: 1,
          potential: 5,
          suggestedStepsJson: JSON.stringify([
            "Definir esquema do CSV",
            "Criar notebook de análise",
          ]),
          source: "HEURISTIC",
        },
      });

      await createFocusSession(
        createFocusSessionSchema.parse({
          cardId: card.id,
          mode: "FOCUS",
          plannedMinutes: 30,
          completedMinutes: 30,
          status: "COMPLETED",
          notes: "Bloco produtivo",
        }),
      );

      const snapshot = await buildJsonExport();

      expect(snapshot.app).toBe("JARVIS — Organizador de Tarefas");
      expect(snapshot.version).toBe("1.0");
      expect(Number.isNaN(Date.parse(snapshot.exportedAt))).toBe(false);
      expect(snapshot.summary).toMatchObject({
        categoriesCount: 1,
        goalsCount: 1,
        cardsCount: 1,
        tasksCount: 2,
        completedTasksCount: 1,
        focusSessionsCount: 1,
      });
      expect(snapshot.summary.focusStats.completedFocusSessions).toBe(1);
      expect(snapshot.summary.focusStats.totalFocusMinutes).toBe(30);

      expect(snapshot.categories).toHaveLength(1);
      expect(snapshot.goals).toHaveLength(1);
      expect(snapshot.cards).toHaveLength(1);
      expect(snapshot.cards[0].tags.map((t) => t.name)).toEqual([
        "dados",
        "python",
      ]);
      expect(snapshot.cards[0].aiInsight?.suggestedSteps).toEqual([
        "Definir esquema do CSV",
        "Criar notebook de análise",
      ]);
      expect(snapshot.focusSessions).toHaveLength(1);
      expect(snapshot.focusSessions[0].card?.id).toBe(card.id);
    });
  });

  describe("buildCardsCsvExport", () => {
    it("gera CSV com BOM UTF-8, acentos pt-BR, escape RFC 4180 e proteção contra Formula Injection", async () => {
      const category = await createCategory(
        createCategorySchema.parse({
          name: "Automação & IA",
          color: "#4EDEA3",
        }),
      );

      await createCard(
        createCardSchema.parse({
          title: 'Automação "JARVIS", versão 1',
          description: "Linha 1 com acentuação: ação, coração\nLinha 2",
          status: "VALIDATING",
          priority: "HIGH",
          categoryId: category.id,
          tags: ["ia", "automação"],
          tasks: [
            { title: "Passo 1", done: true },
            { title: "Passo 2", done: false },
          ],
        }),
      );

      await createCard(
        createCardSchema.parse({
          title: "=CMD|'/C calc'!A0",
          description: "+1+1 teste de fórmula",
          status: "IDEA",
          priority: "LOW",
        }),
      );

      const csv = await buildCardsCsvExport();

      expect(csv.startsWith("\uFEFF")).toBe(true);
      const withoutBom = csv.slice(1);
      expect(
        withoutBom.startsWith(
          "id,titulo,descricao,status,prioridade,categoria,objetivo,tags,tarefas_concluidas,tarefas_total,criado_em,atualizado_em\r\n",
        ),
      ).toBe(true);

      // Acentos, aspas e quebra de linha escapados
      expect(withoutBom).toContain('"Automação ""JARVIS"", versão 1"');
      expect(withoutBom).toContain(
        '"Linha 1 com acentuação: ação, coração\nLinha 2"',
      );
      expect(withoutBom).toContain("Automação & IA");
      expect(withoutBom).toContain(",1,2,");

      // Formula injection neutralizada
      expect(withoutBom).toContain("'=CMD|'/C calc'!A0");
      expect(withoutBom).not.toContain(",=CMD|'/C calc'!A0");
      expect(withoutBom).toContain("'+1+1 teste de fórmula");
    });
  });

  describe("contrato HTTP GET /api/export", () => {
    it("retorna headers corretos para JSON, CSV com fórmula neutralizada e 400 para formato inválido", async () => {
      await db.card.create({
        data: {
          title: " =CMD|'/C calc'!A0",
          description: "\n=1+1 payload",
          status: "IDEA",
          priority: "HIGH",
        },
      });

      // 1. JSON (default quando ?format é omitido)
      const jsonRes = await getExportRoute(
        new NextRequest("http://localhost/api/export"),
      );
      expect(jsonRes.status).toBe(200);
      expect(jsonRes.headers.get("Content-Type")).toBe(
        "application/json; charset=utf-8",
      );
      expect(jsonRes.headers.get("Cache-Control")).toBe("no-store");
      expect(jsonRes.headers.get("Content-Disposition")).toMatch(
        /^attachment; filename="jarvis-dados-\d{4}-\d{2}-\d{2}\.json"$/,
      );

      const jsonBody = (await jsonRes.json()) as JarvisJsonExport;
      expect(jsonBody.app).toBe("JARVIS — Organizador de Tarefas");
      expect(jsonBody.cards).toHaveLength(1);

      // 2. CSV com payload com espaço/quebra de linha neutralizado
      const csvRes = await getExportRoute(
        new NextRequest("http://localhost/api/export?format=csv"),
      );
      expect(csvRes.status).toBe(200);
      expect(csvRes.headers.get("Content-Type")).toBe(
        "text/csv; charset=utf-8",
      );
      expect(csvRes.headers.get("Cache-Control")).toBe("no-store");
      expect(csvRes.headers.get("Content-Disposition")).toMatch(
        /^attachment; filename="jarvis-dados-\d{4}-\d{2}-\d{2}\.csv"$/,
      );

      const csvBytes = new Uint8Array(await csvRes.arrayBuffer());
      // UTF-8 BOM (EF BB BF) nos bytes HTTP para compatibilidade com Excel no Windows
      expect(Array.from(csvBytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
      const csvBody = new TextDecoder("utf-8").decode(csvBytes);
      expect(csvBody).toContain("' =CMD|'/C calc'!A0");
      expect(csvBody).toContain('"\'\n=1+1 payload"');

      // 3. Formato inválido → HTTP 400
      const invalidRes = await getExportRoute(
        new NextRequest("http://localhost/api/export?format=invalido"),
      );
      expect(invalidRes.status).toBe(400);
      const invalidBody = (await invalidRes.json()) as { error: string };
      expect(invalidBody.error).toContain("Formato");
    });
  });
});
