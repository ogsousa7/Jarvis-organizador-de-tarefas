import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCardSchema } from "@/features/cards/schemas";
import { createCard } from "@/features/cards/service";
import { createCategorySchema } from "@/features/categories/schemas";
import { createCategory } from "@/features/categories/service";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { resetTestDatabase } from "@/test/db-helper";
import {
  callGeminiJson,
  DEFAULT_GEMINI_MODEL,
  generateStructuredIdeaWithGemini,
} from "./gemini-client";
import {
  brainDumpInputSchema,
  cardAnalysisOutputSchema,
  organizeIdeaInputSchema,
  structuredIdeaOutputSchema,
} from "./schemas";
import {
  analyzeCardWithAi,
  getAiStatus,
  organizeIdea,
  processBrainDump,
} from "./service";

async function seedDefaultCategories() {
  const defs = [
    { name: "Conteúdo/Vídeo", color: "#8B5CF6" },
    { name: "Produto Digital", color: "#06B6D4" },
    { name: "Estudos", color: "#3B82F6" },
    { name: "Negócio", color: "#10B981" },
    { name: "Pessoal", color: "#F59E0B" },
  ];

  for (const def of defs) {
    await createCategory(createCategorySchema.parse(def));
  }
}

describe("AI domain (schemas, gemini client & service)", () => {
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  const originalGeminiModel = process.env.GEMINI_MODEL;

  beforeEach(async () => {
    await resetTestDatabase();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    if (originalGeminiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalGeminiKey;
    }
    if (originalGeminiModel === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = originalGeminiModel;
    }
  });

  describe("Zod input validation & status", () => {
    it("rejeita entradas inválidas em organizeIdea e brainDump", () => {
      expect(organizeIdeaInputSchema.safeParse({ rawText: "oi" }).success).toBe(
        false,
      );
      expect(
        organizeIdeaInputSchema.safeParse({ rawText: "a".repeat(2001) })
          .success,
      ).toBe(false);
      expect(
        brainDumpInputSchema.safeParse({ rawText: "curto" }).success,
      ).toBe(false);
      expect(
        brainDumpInputSchema.safeParse({ rawText: "a".repeat(6001) }).success,
      ).toBe(false);
    });

    it("reporta status correto com e sem GEMINI_API_KEY", () => {
      const unconfigured = getAiStatus();
      expect(unconfigured.configured).toBe(false);
      expect(unconfigured.provider).toBe("HEURISTIC");

      process.env.GEMINI_API_KEY = "test-secret-key-123";
      process.env.GEMINI_MODEL = "gemini-2.5-flash";
      const configured = getAiStatus();
      expect(configured.configured).toBe(true);
      expect(configured.provider).toBe("GEMINI");
      expect(configured.model).toBe(DEFAULT_GEMINI_MODEL);
    });
  });

  describe("Gemini HTTP client with fetch stub", () => {
    it("faz parse e validação Zod com sucesso quando Gemini retorna JSON válido", async () => {
      process.env.GEMINI_API_KEY = "secret-key-should-not-leak";

      const validPayload = {
        title: "Roteiro de Reels sobre automação com Python",
        description:
          "Vídeo curto demonstrando como economizar 2 horas por dia automatizando planilhas em Python.",
        categoryName: "Conteúdo/Vídeo",
        priority: "HIGH",
        tags: ["reels", "python", "automacao"],
        nextSteps: [
          "Escrever gancho de 3 segundos destacando a dor do trabalho manual",
          "Gravar tela executando o script Python em tempo real",
          "Editar cortes rápidos com legendas grandes e publicar no Instagram",
        ],
        summary:
          "Alto potencial orgânico com custo zero. Excelente formato curto para atrair audiência técnica.",
        effort: 2,
        cost: 1,
        potential: 5,
      };

      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: JSON.stringify(validPayload) }],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
      vi.stubGlobal("fetch", fetchMock);

      const result = await generateStructuredIdeaWithGemini({
        rawText: "Fazer reels mostrando script python que automatiza planilha",
        availableCategories: ["Conteúdo/Vídeo", "Estudos"],
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.source).toBe("GEMINI");
        expect(result.data.title).toBe(validPayload.title);
        expect(result.data.nextSteps).toHaveLength(3);
      }

      // Garante que a chave foi enviada no header e nunca na URL
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [
        string,
        RequestInit,
      ];
      expect(calledUrl).toContain(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      );
      expect(calledUrl).not.toContain("secret-key-should-not-leak");
      expect(
        (calledInit.headers as Record<string, string>)["x-goog-api-key"],
      ).toBe("secret-key-should-not-leak");
    });

    it("retorna falha segura sem vazar a chave quando Gemini retorna HTTP 500 ou JSON malformado", async () => {
      process.env.GEMINI_API_KEY = "super-secret-api-key-999";

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response("Internal Error", { status: 500 })),
      );

      const error500 = await callGeminiJson({
        systemPrompt: "sys",
        userPrompt: "user",
        schema: structuredIdeaOutputSchema,
      });

      expect(error500.ok).toBe(false);
      if (!error500.ok) {
        expect(error500.reason).toContain("500");
        expect(error500.reason).not.toContain("super-secret-api-key-999");
      }

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [{ text: "{ json quebrado sem fechar" }],
                  },
                },
              ],
            }),
            { status: 200 },
          ),
        ),
      );

      const malformedJson = await callGeminiJson({
        systemPrompt: "sys",
        userPrompt: "user",
        schema: cardAnalysisOutputSchema,
      });

      expect(malformedJson.ok).toBe(false);
      if (!malformedJson.ok) {
        expect(malformedJson.reason).toContain("JSON");
        expect(malformedJson.reason).not.toContain("super-secret-api-key-999");
      }
    });

    it("remove markdown fences (```json ... ```) e valida a saída do Gemini com sucesso", async () => {
      process.env.GEMINI_API_KEY = "valid-fenced-key";

      const fencedPayload = {
        summary:
          "Ideia clara e de baixo custo inicial, com ótimo potencial para gerar consistência semanal.",
        effort: 2,
        cost: 1,
        potential: 4,
        suggestedSteps: [
          "Definir o tema principal e o objetivo da entrega",
          "Produzir versão enxuta em um bloco Pomodoro",
          "Publicar e registrar feedback para a próxima iteração",
        ],
      };

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        text: `\`\`\`json\n${JSON.stringify(fencedPayload)}\n\`\`\``,
                      },
                    ],
                  },
                },
              ],
            }),
            { status: 200 },
          ),
        ),
      );

      const result = await callGeminiJson({
        systemPrompt: "sys",
        userPrompt: "user",
        schema: cardAnalysisOutputSchema,
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.source).toBe("GEMINI");
        expect(result.data.potential).toBe(4);
        expect(result.data.suggestedSteps).toHaveLength(3);
      }
    });

    it("trata AbortError (timeout) retornando falha limpa sem vazar a chave", async () => {
      process.env.GEMINI_API_KEY = "secret-timeout-key";

      const abortError = new Error("The operation was aborted");
      abortError.name = "AbortError";
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abortError));

      const result = await callGeminiJson({
        systemPrompt: "sys",
        userPrompt: "user",
        schema: structuredIdeaOutputSchema,
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toContain("Tempo limite");
        expect(result.reason).not.toContain("secret-timeout-key");
      }
    });
  });

  describe("service persistence (organizeIdea, processBrainDump, analyzeCardWithAi)", () => {
    it("organizeIdea cria cartão no topo de IDEA + 3 tasks + CardAiInsight inicial (fallback heurístico)", async () => {
      await seedDefaultCategories();

      const existing = await createCard(
        createCardSchema.parse({ title: "Cartão antigo em IDEA", status: "IDEA" }),
      );
      expect(existing.position).toBe(0);

      const result = await organizeIdea({
        rawText:
          "Gravar um vídeo curto para TikTok e Instagram mostrando o JARVIS funcionando",
      });

      expect(result.source).toBe("HEURISTIC");
      expect(result.card.status).toBe("IDEA");
      expect(result.card.position).toBe(0);
      expect(result.card.category?.name).toBe("Conteúdo/Vídeo");
      expect(result.card.tags.length).toBeGreaterThanOrEqual(2);
      expect(result.card.tasks).toHaveLength(3);
      expect(result.card.aiInsight).not.toBeNull();
      expect(result.card.aiInsight?.source).toBe("HEURISTIC");
      expect(result.card.aiInsight?.suggestedSteps).toHaveLength(3);
      expect(result.card.aiInsight?.effort).toBeGreaterThanOrEqual(1);
      expect(result.card.aiInsight?.effort).toBeLessThanOrEqual(5);

      // Cartão antigo foi deslocado para posição 1
      const oldCard = await db.card.findUniqueOrThrow({
        where: { id: existing.id },
      });
      expect(oldCard.position).toBe(1);
    });

    it("organizeIdea faz fallback seguro para HEURISTIC quando Gemini retorna erro 500", async () => {
      await seedDefaultCategories();
      process.env.GEMINI_API_KEY = "fake-key-for-fallback";
      vi.spyOn(console, "warn").mockImplementation(() => {});
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response("Service Unavailable", { status: 500 })),
      );

      const result = await organizeIdea({
        rawText:
          "Estudar estruturas de dados em Python focando em deque, filas e pilhas",
      });

      expect(result.source).toBe("HEURISTIC");
      expect(result.card.category?.name).toBe("Estudos");
      expect(result.card.tasks).toHaveLength(3);
      expect(result.card.aiInsight?.source).toBe("HEURISTIC");
    });

    it("organizeIdea executa caminho feliz com source GEMINI e respeita override de priority", async () => {
      await seedDefaultCategories();
      process.env.GEMINI_API_KEY = "valid-organize-key";

      const geminiIdea = {
        title: "Série de Reels sobre Engenharia de Dados na prática",
        description:
          "Mostrar projetos reais em Python e SQL para construir autoridade técnica desde o curso técnico.",
        categoryName: "Conteúdo/Vídeo",
        priority: "MEDIUM",
        tags: ["reels", "dados", "python"],
        nextSteps: [
          "Listar 3 problemas reais resolvidos com Python no último mês",
          "Gravar primeiro roteiro curto de 45 segundos com demonstração de código",
          "Publicar com CTA convidando seguidores a comentar dúvidas",
        ],
        summary:
          "Excelente alavanca orgânica para combinar estudos com construção de audiência.",
        effort: 2,
        cost: 1,
        potential: 5,
      };

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [
                      { text: `\`\`\`json\n${JSON.stringify(geminiIdea)}\n\`\`\`` },
                    ],
                  },
                },
              ],
            }),
            { status: 200 },
          ),
        ),
      );

      const result = await organizeIdea({
        rawText: "Fazer série de vídeos curtos mostrando projetos de dados",
        priority: "HIGH",
      });

      expect(result.source).toBe("GEMINI");
      expect(result.card.title).toBe(geminiIdea.title);
      expect(result.card.priority).toBe("HIGH"); // override explícito respeitado
      expect(result.card.category?.name).toBe("Conteúdo/Vídeo");
      expect(result.card.tasks).toHaveLength(3);
      expect(result.card.aiInsight?.source).toBe("GEMINI");
      expect(result.card.aiInsight?.potential).toBe(5);
    });

    it("organizeIdea faz fallback para HEURISTIC quando Gemini viola contrato Zod ou sofre timeout", async () => {
      await seedDefaultCategories();
      process.env.GEMINI_API_KEY = "fake-zod-key";
      vi.spyOn(console, "warn").mockImplementation(() => {});

      // 1. JSON sintaticamente válido mas fora do contrato Zod (effort=99 e apenas 1 passo)
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        text: JSON.stringify({
                          title: "Ideia inválida",
                          description: "Descrição longa o suficiente para passar.",
                          categoryName: "Produto Digital",
                          priority: "HIGH",
                          tags: ["oferta", "ebook"],
                          nextSteps: ["Apenas um passo"],
                          summary: "Resumo tático com mais de dez caracteres.",
                          effort: 99,
                          cost: 1,
                          potential: 5,
                        }),
                      },
                    ],
                  },
                },
              ],
            }),
            { status: 200 },
          ),
        ),
      );

      const zodFallback = await organizeIdea({
        rawText: "Criar ebook low ticket com landing page de captura",
      });
      expect(zodFallback.source).toBe("HEURISTIC");
      expect(zodFallback.card.category?.name).toBe("Produto Digital");
      expect(zodFallback.card.tasks).toHaveLength(3);
      expect(zodFallback.card.aiInsight?.effort).toBeLessThanOrEqual(5);

      // 2. Timeout (AbortError) no fetch
      const abortError = new Error("Timeout");
      abortError.name = "AbortError";
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abortError));

      const timeoutFallback = await organizeIdea({
        rawText: "Organizar rotina diária de treino na academia e sono",
      });
      expect(timeoutFallback.source).toBe("HEURISTIC");
      expect(timeoutFallback.card.category?.name).toBe("Pessoal");
      expect(timeoutFallback.card.tasks).toHaveLength(3);
    });

    it("organizeIdea trata entrada curta com quebra de linha ('a\\nb') e lança NotFoundError para referências inválidas", async () => {
      const shortRes = await organizeIdea({ rawText: "a\nb" });
      expect(shortRes.card.title.length).toBeGreaterThanOrEqual(3);
      expect(
        structuredIdeaOutputSchema.safeParse({
          title: shortRes.card.title,
          description: shortRes.card.description,
          categoryName: "Negócio",
          priority: shortRes.card.priority,
          tags: shortRes.card.tags.map((t) => t.name),
          nextSteps: shortRes.card.tasks.map((t) => t.title),
          summary: shortRes.card.aiInsight?.summary ?? "",
          effort: shortRes.card.aiInsight?.effort ?? 1,
          cost: shortRes.card.aiInsight?.cost ?? 1,
          potential: shortRes.card.aiInsight?.potential ?? 1,
        }).success,
      ).toBe(true);

      await expect(
        organizeIdea({
          rawText: "Ideia com categoria inexistente",
          categoryId: "cat-nao-existe",
        }),
      ).rejects.toBeInstanceOf(NotFoundError);

      await expect(
        organizeIdea({
          rawText: "Ideia com objetivo inexistente",
          goalId: "goal-nao-existe",
        }),
      ).rejects.toBeInstanceOf(NotFoundError);
    });

    it("processBrainDump separa despejo em múltiplos cartões com tarefas e insights persistidos", async () => {
      await seedDefaultCategories();

      const dumpText = [
        "- Gravar vídeo curto no Reels mostrando minha rotina de estudos",
        "- Criar landing page para meu primeiro produto digital low ticket",
        "- Revisar exercícios de SQL e índices em banco de dados",
      ].join("\n");

      const result = await processBrainDump({ rawText: dumpText });

      expect(result.source).toBe("HEURISTIC");
      expect(result.cards).toHaveLength(3);

      const categoryNames = result.cards.map((card) => card.category?.name);
      expect(categoryNames).toContain("Conteúdo/Vídeo");
      expect(categoryNames).toContain("Produto Digital");
      expect(categoryNames).toContain("Estudos");

      for (let i = 0; i < result.cards.length; i += 1) {
        expect(result.cards[i].position).toBe(i);
        expect(result.cards[i].tasks).toHaveLength(3);
        expect(result.cards[i].aiInsight).not.toBeNull();
      }

      expect(await db.card.count()).toBe(3);
      expect(await db.task.count()).toBe(9);
      expect(await db.cardAiInsight.count()).toBe(3);
    });

    it("processBrainDump divide parágrafo corrido usando conectores com acento (também, outra ideia)", async () => {
      await seedDefaultCategories();

      const proseDump =
        "Gravar vídeo no TikTok mostrando automação com IA, também preciso estudar deque e pilhas em Python. Outra ideia é montar proposta comercial para novos clientes do Independência Digital.";

      const result = await processBrainDump({ rawText: proseDump });

      expect(result.source).toBe("HEURISTIC");
      expect(result.cards).toHaveLength(3);
      expect(result.cards.map((card) => card.category?.name)).toEqual([
        "Conteúdo/Vídeo",
        "Estudos",
        "Negócio",
      ]);
    });

    it("analyzeCardWithAi persiste CardAiInsight, faz upsert na reanálise e lança NotFoundError para ID inexistente", async () => {
      await seedDefaultCategories();

      const card = await createCard(
        createCardSchema.parse({
          title: "Automação comercial no WhatsApp para clientes",
          description: "Qualificar leads e agendar reuniões automaticamente",
          tags: ["automacao", "vendas"],
        }),
      );

      // Primeira análise (HEURISTIC)
      const firstAnalysis = await analyzeCardWithAi(card.id);
      expect(firstAnalysis.source).toBe("HEURISTIC");
      expect(firstAnalysis.insight.cardId).toBe(card.id);
      expect(firstAnalysis.insight.suggestedSteps).toHaveLength(3);
      expect(firstAnalysis.insight.potential).toBeGreaterThanOrEqual(1);
      expect(firstAnalysis.insight.potential).toBeLessThanOrEqual(5);

      // Segunda análise (GEMINI via fetch stub) deve fazer upsert sem duplicar registro
      process.env.GEMINI_API_KEY = "valid-test-key";
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        text: JSON.stringify({
                          summary:
                            "Automação comercial com excelente retorno financeiro e validação rápida via WhatsApp.",
                          effort: 3,
                          cost: 2,
                          potential: 5,
                          suggestedSteps: [
                            "Mapear as 5 perguntas de qualificação mais frequentes",
                            "Configurar fluxo de resposta automática com webhook",
                            "Testar o funil com os próximos 10 leads reais",
                          ],
                        }),
                      },
                    ],
                  },
                },
              ],
            }),
            { status: 200 },
          ),
        ),
      );

      const secondAnalysis = await analyzeCardWithAi(card.id);
      expect(secondAnalysis.source).toBe("GEMINI");
      expect(secondAnalysis.insight.id).toBe(firstAnalysis.insight.id);
      expect(secondAnalysis.insight.source).toBe("GEMINI");
      expect(secondAnalysis.insight.potential).toBe(5);
      expect(await db.cardAiInsight.count({ where: { cardId: card.id } })).toBe(1);

      // ID inexistente → NotFoundError (mapeado para 404 na API)
      await expect(analyzeCardWithAi("card-inexistente")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });
});
