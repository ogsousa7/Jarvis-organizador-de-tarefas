import { describe, expect, it, vi } from "vitest";
import {
  ELIAS_EVAL_BENCHMARK,
  HEURISTIC_EVAL_RUNNER,
  evaluateBrainDump,
  evaluateCardAnalysis,
  evaluateStructuredIdea,
  runAiEvalSuite,
  type AiEvalRunner,
} from "./evals";

describe("AI evals benchmark (JARVIS Fase 4)", () => {
  it("cobre os casos reais do Elias (incluindo ambíguos e analyzeCard) e atinge score geral >= 85%", async () => {
    expect(ELIAS_EVAL_BENCHMARK.length).toBeGreaterThanOrEqual(8);
    expect(
      ELIAS_EVAL_BENCHMARK.some((evalCase) => evalCase.kind === "analyze"),
    ).toBe(true);

    const report = await runAiEvalSuite();

    expect(report.totalCases).toBe(ELIAS_EVAL_BENCHMARK.length);
    expect(report.overallScore).toBeGreaterThanOrEqual(85);
    expect(report.passedCases).toBe(ELIAS_EVAL_BENCHMARK.length);

    for (const item of report.cases) {
      expect(
        item.score,
        `Caso "${item.label}" abaixo de 85%`,
      ).toBeGreaterThanOrEqual(85);
      expect(
        item.checks.every((check) => check.passed),
        `Falha em "${item.label}": ${item.checks
          .filter((check) => !check.passed)
          .map((check) => `${check.name}: ${check.reason}`)
          .join("; ")}`,
      ).toBe(true);
    }
  });

  it("permite injetar um runner customizado (ex.: Gemini assíncrono no futuro)", async () => {
    const organizeSpy = vi.fn(
      async (input: string, categories: ReadonlyArray<string>) =>
        HEURISTIC_EVAL_RUNNER.organize(input, categories),
    );
    const brainDumpSpy = vi.fn(
      async (input: string, categories: ReadonlyArray<string>) =>
        HEURISTIC_EVAL_RUNNER.brainDump(input, categories),
    );
    const analyzeSpy = vi.fn(async (context) =>
      HEURISTIC_EVAL_RUNNER.analyze(context),
    );

    const customRunner: AiEvalRunner = {
      organize: organizeSpy,
      brainDump: brainDumpSpy,
      analyze: analyzeSpy,
    };

    const report = await runAiEvalSuite(customRunner);

    expect(report.overallScore).toBeGreaterThanOrEqual(85);
    expect(organizeSpy).toHaveBeenCalledTimes(7);
    expect(brainDumpSpy).toHaveBeenCalledTimes(1);
    expect(analyzeSpy).toHaveBeenCalledTimes(1);
  });

  it("avaliadores penalizam saídas ruins em organize, brain-dump e analyze (sem falsos positivos)", () => {
    const badIdea = {
      title: "Ideia de vídeo",
      description: "Descrição simples para testar o avaliador determinístico.",
      categoryName: "Pessoal", // categoria incorreta para vídeo
      priority: "MEDIUM",
      tags: ["video", "reels"],
      nextSteps: [
        "Passo duplicado para teste",
        "Passo duplicado para teste",
        "Curto",
      ],
      summary: "Resumo tático com mais de vinte caracteres para o teste.",
      effort: 2,
      cost: 1,
      potential: 4,
    };

    const evaluatedIdea = evaluateStructuredIdea(badIdea, "Conteúdo/Vídeo");
    expect(evaluatedIdea.score).toBeLessThan(85);
    expect(
      evaluatedIdea.checks.find((c) => c.name === "categoryAccurate")?.passed,
    ).toBe(false);
    expect(
      evaluatedIdea.checks.find((c) => c.name === "stepsQuality")?.passed,
    ).toBe(false);

    const badDump = {
      ideas: [
        {
          title: "Única ideia",
          description: "Apenas uma ideia quando eram esperadas três.",
          categoryName: "Estudos",
          priority: "MEDIUM",
          tags: ["python", "estudos"],
          nextSteps: [
            "Revisar conceito inicial em 30 minutos",
            "Resolver dois exercícios práticos de fixação",
            "Anotar resumo técnico no caderno de estudos",
          ],
          summary: "Resumo tático coerente para validar falha na contagem.",
          effort: 2,
          cost: 1,
          potential: 4,
        },
      ],
    };

    const evaluatedDump = evaluateBrainDump(badDump, {
      minIdeas: 3,
      expectedCategories: ["Conteúdo/Vídeo", "Estudos", "Negócio"],
    });
    expect(evaluatedDump.score).toBeLessThan(85);
    expect(
      evaluatedDump.checks.find((c) => c.name === "ideaCountValid")?.passed,
    ).toBe(false);
    expect(
      evaluatedDump.checks.find((c) => c.name === "categoryCoverage")?.passed,
    ).toBe(false);

    const repeatedTask = "Mapear gargalo do atendimento comercial";
    const badAnalysis = {
      summary: "Resumo tático válido com mais de vinte caracteres.",
      effort: 2,
      cost: 1,
      potential: 4,
      suggestedSteps: [
        repeatedTask,
        "Montar protótipo enxuto para validar em campo",
        "Medir tempo economizado na primeira semana",
      ],
    };

    const evaluatedAnalysis = evaluateCardAnalysis(badAnalysis, [repeatedTask]);
    expect(evaluatedAnalysis.score).toBeLessThan(85);
    expect(
      evaluatedAnalysis.checks.find((c) => c.name === "avoidsExistingTasks")
        ?.passed,
    ).toBe(false);
  });
});
