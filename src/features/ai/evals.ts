import {
  analyzeCardHeuristic,
  normalizeText,
  organizeIdeaHeuristic,
  processBrainDumpHeuristic,
  type CanonicalCategoryName,
  type CardAnalysisContext,
} from "./heuristic";
import {
  brainDumpOutputSchema,
  cardAnalysisOutputSchema,
  structuredIdeaOutputSchema,
  type BrainDumpOutput,
  type CardAnalysisOutput,
  type StructuredIdeaOutput,
} from "./schemas";

export interface EvalCheckResult {
  name: string;
  passed: boolean;
  reason?: string;
}

export interface SingleIdeaEvalCase {
  id: string;
  label: string;
  kind: "organize";
  input: string;
  expectedCategory: CanonicalCategoryName;
}

export interface BrainDumpEvalCase {
  id: string;
  label: string;
  kind: "brain-dump";
  input: string;
  minIdeas: number;
  expectedCategories: CanonicalCategoryName[];
}

export interface AnalyzeCardEvalCase {
  id: string;
  label: string;
  kind: "analyze";
  context: CardAnalysisContext;
}

export type AiEvalCase =
  | SingleIdeaEvalCase
  | BrainDumpEvalCase
  | AnalyzeCardEvalCase;

export interface AiEvalRunner {
  organize: (
    input: string,
    availableCategories: ReadonlyArray<string>,
  ) => unknown | Promise<unknown>;
  brainDump: (
    input: string,
    availableCategories: ReadonlyArray<string>,
  ) => unknown | Promise<unknown>;
  analyze: (context: CardAnalysisContext) => unknown | Promise<unknown>;
}

export interface AiEvalCaseReport {
  id: string;
  label: string;
  kind: AiEvalCase["kind"];
  score: number;
  passed: boolean;
  checks: EvalCheckResult[];
}

export interface AiEvalSuiteReport {
  overallScore: number;
  passedCases: number;
  totalCases: number;
  cases: AiEvalCaseReport[];
}

export const DEFAULT_EVAL_CATEGORIES: readonly CanonicalCategoryName[] = [
  "Conteúdo/Vídeo",
  "Produto Digital",
  "Estudos",
  "Negócio",
  "Pessoal",
] as const;

export const HEURISTIC_EVAL_RUNNER: AiEvalRunner = {
  organize: (input, availableCategories) =>
    organizeIdeaHeuristic(input, { availableCategoryNames: availableCategories }),
  brainDump: (input, availableCategories) =>
    processBrainDumpHeuristic(input, {
      availableCategoryNames: availableCategories,
    }),
  analyze: (context) => analyzeCardHeuristic(context),
};

export const ELIAS_EVAL_BENCHMARK: readonly AiEvalCase[] = [
  {
    id: "video-curto-ia",
    label: "Vídeo curto sobre IA e JARVIS",
    kind: "organize",
    input:
      "Gravar um vídeo curto para TikTok e Reels mostrando como criei meu segundo cérebro JARVIS com IA para organizar tarefas",
    expectedCategory: "Conteúdo/Vídeo",
  },
  {
    id: "produto-digital-low-ticket",
    label: "Produto digital low ticket",
    kind: "organize",
    input:
      "Lançar um ebook e mini curso low ticket com landing page ensinando automações práticas com IA",
    expectedCategory: "Produto Digital",
  },
  {
    id: "estudo-python-deque",
    label: "Estudo Python deque e filas",
    kind: "organize",
    input:
      "Estudar Aula 002 de Python praticando collections.deque, filas, pilhas e tuplas com exercícios de complexidade",
    expectedCategory: "Estudos",
  },
  {
    id: "automacao-comercial-independencia",
    label: "Automação comercial Independência Digital",
    kind: "organize",
    input:
      "Criar automação comercial no WhatsApp para qualificar clientes e aumentar vendas do Independência Digital com o Brayan",
    expectedCategory: "Negócio",
  },
  {
    id: "rotina-pessoal-saude",
    label: "Rotina pessoal de treino e sono",
    kind: "organize",
    input:
      "Organizar minha rotina diária de treino na academia, sono regular e descanso para manter saúde e energia",
    expectedCategory: "Pessoal",
  },
  {
    id: "brain-dump-tres-ideias",
    label: "Despejo com 3 ideias no mesmo texto",
    kind: "brain-dump",
    input: [
      "- Gravar vídeo para YouTube explicando meu roadmap de Engenharia de Dados",
      "- Estudar consultas SQL avançadas com joins e índices no banco de dados",
      "- Montar proposta comercial de automação para novos clientes do Independência Digital",
    ].join("\n"),
    minIdeas: 3,
    expectedCategories: ["Conteúdo/Vídeo", "Estudos", "Negócio"],
  },
  {
    id: "ambiguo-bastidores-feed",
    label: "Caso ambíguo: bastidores da rotina para feed e seguidores",
    kind: "organize",
    input:
      "Mostrar os bastidores da minha rotina construindo o sistema para publicar no feed e atrair seguidores orgânicos",
    expectedCategory: "Conteúdo/Vídeo",
  },
  {
    id: "ambiguo-material-pago-captura",
    label: "Caso ambíguo: material pago enxuto com página de captura",
    kind: "organize",
    input:
      "Estruturar um material pago enxuto com página de captura para começar a monetizar minha audiência com entregas práticas",
    expectedCategory: "Produto Digital",
  },
  {
    id: "analyze-card-automacao",
    label: "Análise tática de cartão evitando passos já existentes",
    kind: "analyze",
    context: {
      title: "Automação de qualificação de leads no WhatsApp",
      description:
        "Fluxo para filtrar interessados no serviço de automação do Independência Digital e agendar reuniões automaticamente.",
      categoryName: "Negócio",
      tags: ["automacao", "comercial", "whatsapp"],
      existingTaskTitles: [
        'Mapear o fluxo atual e o principal gargalo comercial de "Automação de qualificação de leads no WhatsApp"',
      ],
    },
  },
];

function checkStepsQuality(steps: ReadonlyArray<string>): EvalCheckResult {
  if (steps.length !== 3) {
    return {
      name: "stepsQuality",
      passed: false,
      reason: `Esperados 3 passos, recebidos ${steps.length}`,
    };
  }

  const normalizedUnique = new Set<string>();
  for (const step of steps) {
    const trimmed = step.trim();
    if (trimmed.length < 10) {
      return {
        name: "stepsQuality",
        passed: false,
        reason: `Passo muito curto (< 10 chars): "${trimmed}"`,
      };
    }
    normalizedUnique.add(normalizeText(trimmed));
  }

  if (normalizedUnique.size !== 3) {
    return {
      name: "stepsQuality",
      passed: false,
      reason: "Os 3 próximos passos precisam ser distintos entre si",
    };
  }

  return { name: "stepsQuality", passed: true };
}

function checkTagsQuality(tags: ReadonlyArray<string>): EvalCheckResult {
  if (tags.length < 2 || tags.length > 4) {
    return {
      name: "tagsQuality",
      passed: false,
      reason: `Esperadas 2 a 4 tags, recebidas ${tags.length}`,
    };
  }

  const seen = new Set<string>();
  for (const tag of tags) {
    const isNormalized =
      tag.length >= 1 &&
      tag.length <= 40 &&
      tag === tag.toLowerCase() &&
      !tag.startsWith("#") &&
      !tag.includes(" ");

    if (!isNormalized) {
      return {
        name: "tagsQuality",
        passed: false,
        reason: `Tag fora do padrão normalizado: "${tag}"`,
      };
    }
    seen.add(tag);
  }

  if (seen.size !== tags.length) {
    return {
      name: "tagsQuality",
      passed: false,
      reason: "Tags duplicadas detectadas",
    };
  }

  return { name: "tagsQuality", passed: true };
}

function checkScoresValid(output: {
  effort: number;
  cost: number;
  potential: number;
  summary: string;
}): EvalCheckResult {
  const validScore = (value: number) =>
    Number.isInteger(value) && value >= 1 && value <= 5;

  if (
    !validScore(output.effort) ||
    !validScore(output.cost) ||
    !validScore(output.potential)
  ) {
    return {
      name: "scoresValid",
      passed: false,
      reason: `Scores fora do intervalo inteiro 1..5 (effort=${output.effort}, cost=${output.cost}, potential=${output.potential})`,
    };
  }

  if (output.summary.trim().length < 20) {
    return {
      name: "scoresValid",
      passed: false,
      reason: "Resumo tático muito curto (< 20 chars)",
    };
  }

  return { name: "scoresValid", passed: true };
}

export function evaluateStructuredIdea(
  output: unknown,
  expectedCategory: CanonicalCategoryName,
): { score: number; checks: EvalCheckResult[] } {
  const schemaResult = structuredIdeaOutputSchema.safeParse(output);

  if (!schemaResult.success) {
    return {
      score: 0,
      checks: [
        {
          name: "schemaValid",
          passed: false,
          reason: schemaResult.error.issues[0]?.message ?? "Schema inválido",
        },
        {
          name: "categoryAccurate",
          passed: false,
          reason: "Schema inválido impediu verificação de categoria",
        },
        {
          name: "stepsQuality",
          passed: false,
          reason: "Schema inválido impediu verificação de passos",
        },
        {
          name: "tagsQuality",
          passed: false,
          reason: "Schema inválido impediu verificação de tags",
        },
        {
          name: "scoresValid",
          passed: false,
          reason: "Schema inválido impediu verificação de scores",
        },
      ],
    };
  }

  const parsed: StructuredIdeaOutput = schemaResult.data;
  const categoryMatches =
    normalizeText(parsed.categoryName) === normalizeText(expectedCategory);

  const checks: EvalCheckResult[] = [
    { name: "schemaValid", passed: true },
    {
      name: "categoryAccurate",
      passed: categoryMatches,
      reason: categoryMatches
        ? undefined
        : `Esperado "${expectedCategory}", obtido "${parsed.categoryName}"`,
    },
    checkStepsQuality(parsed.nextSteps),
    checkTagsQuality(parsed.tags),
    checkScoresValid(parsed),
  ];

  const passedCount = checks.filter((check) => check.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return { score, checks };
}

export function evaluateBrainDump(
  output: unknown,
  options: {
    minIdeas: number;
    expectedCategories: ReadonlyArray<CanonicalCategoryName>;
  },
): { score: number; checks: EvalCheckResult[] } {
  const schemaResult = brainDumpOutputSchema.safeParse(output);

  if (!schemaResult.success) {
    return {
      score: 0,
      checks: [
        {
          name: "schemaValid",
          passed: false,
          reason: schemaResult.error.issues[0]?.message ?? "Schema inválido",
        },
        {
          name: "ideaCountValid",
          passed: false,
          reason: "Schema inválido impediu contagem de ideias",
        },
        {
          name: "categoryCoverage",
          passed: false,
          reason: "Schema inválido impediu cobertura de categorias",
        },
        {
          name: "allIdeasQuality",
          passed: false,
          reason: "Schema inválido impediu validação de qualidade",
        },
      ],
    };
  }

  const parsed: BrainDumpOutput = schemaResult.data;
  const uniqueTitles = new Set(
    parsed.ideas.map((idea) => normalizeText(idea.title)),
  );
  const countOk =
    parsed.ideas.length >= options.minIdeas &&
    parsed.ideas.length <= 6 &&
    uniqueTitles.size === parsed.ideas.length;

  const producedCategories = new Set(
    parsed.ideas.map((idea) => normalizeText(idea.categoryName)),
  );
  const missingCategories = options.expectedCategories.filter(
    (expected) => !producedCategories.has(normalizeText(expected)),
  );
  const categoryCoverageOk = missingCategories.length === 0;

  let qualityFailure: string | undefined;
  for (const idea of parsed.ideas) {
    const stepsCheck = checkStepsQuality(idea.nextSteps);
    if (!stepsCheck.passed) {
      qualityFailure = `Ideia "${idea.title}": ${stepsCheck.reason}`;
      break;
    }
    const tagsCheck = checkTagsQuality(idea.tags);
    if (!tagsCheck.passed) {
      qualityFailure = `Ideia "${idea.title}": ${tagsCheck.reason}`;
      break;
    }
    const scoresCheck = checkScoresValid(idea);
    if (!scoresCheck.passed) {
      qualityFailure = `Ideia "${idea.title}": ${scoresCheck.reason}`;
      break;
    }
  }

  const checks: EvalCheckResult[] = [
    { name: "schemaValid", passed: true },
    {
      name: "ideaCountValid",
      passed: countOk,
      reason: countOk
        ? undefined
        : `Esperadas >= ${options.minIdeas} ideias distintas, obtidas ${parsed.ideas.length} (${uniqueTitles.size} únicas)`,
    },
    {
      name: "categoryCoverage",
      passed: categoryCoverageOk,
      reason: categoryCoverageOk
        ? undefined
        : `Categorias ausentes no despejo: ${missingCategories.join(", ")}`,
    },
    {
      name: "allIdeasQuality",
      passed: !qualityFailure,
      reason: qualityFailure,
    },
  ];

  const passedCount = checks.filter((check) => check.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return { score, checks };
}

export function evaluateCardAnalysis(
  output: unknown,
  existingTaskTitles: ReadonlyArray<string> = [],
): { score: number; checks: EvalCheckResult[] } {
  const schemaResult = cardAnalysisOutputSchema.safeParse(output);

  if (!schemaResult.success) {
    return {
      score: 0,
      checks: [
        {
          name: "schemaValid",
          passed: false,
          reason: schemaResult.error.issues[0]?.message ?? "Schema inválido",
        },
        {
          name: "stepsQuality",
          passed: false,
          reason: "Schema inválido impediu verificação de passos",
        },
        {
          name: "scoresValid",
          passed: false,
          reason: "Schema inválido impediu verificação de scores",
        },
        {
          name: "avoidsExistingTasks",
          passed: false,
          reason: "Schema inválido impediu verificação de duplicidade",
        },
      ],
    };
  }

  const parsed: CardAnalysisOutput = schemaResult.data;
  const existingNormalized = new Set(
    existingTaskTitles.map((item) => normalizeText(item.trim())),
  );
  const repeatedStep = parsed.suggestedSteps.find((step) =>
    existingNormalized.has(normalizeText(step.trim())),
  );

  const checks: EvalCheckResult[] = [
    { name: "schemaValid", passed: true },
    checkStepsQuality(parsed.suggestedSteps),
    checkScoresValid(parsed),
    {
      name: "avoidsExistingTasks",
      passed: !repeatedStep,
      reason: repeatedStep
        ? `Passo sugerido repete tarefa já existente: "${repeatedStep}"`
        : undefined,
    },
  ];

  const passedCount = checks.filter((check) => check.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return { score, checks };
}

export async function runAiEvalSuite(
  runner: AiEvalRunner = HEURISTIC_EVAL_RUNNER,
  benchmark: ReadonlyArray<AiEvalCase> = ELIAS_EVAL_BENCHMARK,
): Promise<AiEvalSuiteReport> {
  const cases: AiEvalCaseReport[] = [];

  for (const evalCase of benchmark) {
    if (evalCase.kind === "organize") {
      const output = await runner.organize(
        evalCase.input,
        DEFAULT_EVAL_CATEGORIES,
      );
      const evaluated = evaluateStructuredIdea(output, evalCase.expectedCategory);
      cases.push({
        id: evalCase.id,
        label: evalCase.label,
        kind: evalCase.kind,
        score: evaluated.score,
        passed: evaluated.score >= 85,
        checks: evaluated.checks,
      });
      continue;
    }

    if (evalCase.kind === "brain-dump") {
      const output = await runner.brainDump(
        evalCase.input,
        DEFAULT_EVAL_CATEGORIES,
      );
      const evaluated = evaluateBrainDump(output, {
        minIdeas: evalCase.minIdeas,
        expectedCategories: evalCase.expectedCategories,
      });
      cases.push({
        id: evalCase.id,
        label: evalCase.label,
        kind: evalCase.kind,
        score: evaluated.score,
        passed: evaluated.score >= 85,
        checks: evaluated.checks,
      });
      continue;
    }

    const output = await runner.analyze(evalCase.context);
    const evaluated = evaluateCardAnalysis(
      output,
      evalCase.context.existingTaskTitles ?? [],
    );
    cases.push({
      id: evalCase.id,
      label: evalCase.label,
      kind: evalCase.kind,
      score: evaluated.score,
      passed: evaluated.score >= 85,
      checks: evaluated.checks,
    });
  }

  const totalScore = cases.reduce((acc, item) => acc + item.score, 0);
  const overallScore =
    cases.length > 0 ? Math.round(totalScore / cases.length) : 0;

  return {
    overallScore,
    passedCases: cases.filter((item) => item.passed).length,
    totalCases: cases.length,
    cases,
  };
}
