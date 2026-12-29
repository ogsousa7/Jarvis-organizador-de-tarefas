import type { CardPriority } from "@/features/cards/schemas";
import type {
  BrainDumpOutput,
  CardAnalysisOutput,
  StructuredIdeaOutput,
} from "./schemas";

export type CanonicalCategoryName =
  | "Conteúdo/Vídeo"
  | "Produto Digital"
  | "Estudos"
  | "Negócio"
  | "Pessoal";

interface CategoryRule {
  category: CanonicalCategoryName;
  keywords: Array<{ term: string; weight: number }>;
  defaultTags: string[];
  baseScores: {
    effort: number;
    cost: number;
    potential: number;
  };
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: "Conteúdo/Vídeo",
    keywords: [
      { term: "video", weight: 4 },
      { term: "tiktok", weight: 5 },
      { term: "instagram", weight: 4 },
      { term: "reels", weight: 5 },
      { term: "youtube", weight: 5 },
      { term: "shorts", weight: 4 },
      { term: "roteiro", weight: 4 },
      { term: "gravar", weight: 4 },
      { term: "gravacao", weight: 4 },
      { term: "thumbnail", weight: 4 },
      { term: "thumb", weight: 3 },
      { term: "gancho", weight: 3 },
      { term: "hook", weight: 3 },
      { term: "edicao", weight: 3 },
      { term: "editar", weight: 2 },
      { term: "postar", weight: 3 },
      { term: "stories", weight: 3 },
      { term: "conteudo", weight: 3 },
      { term: "canal", weight: 3 },
      { term: "cortes", weight: 3 },
      { term: "podcast", weight: 4 },
      { term: "audiencia", weight: 3 },
      { term: "seguidores", weight: 4 },
      { term: "feed", weight: 4 },
      { term: "publicar", weight: 3 },
      { term: "bastidores", weight: 3 },
    ],
    defaultTags: ["conteudo", "video", "criacao"],
    baseScores: { effort: 2, cost: 1, potential: 4 },
  },
  {
    category: "Produto Digital",
    keywords: [
      { term: "ebook", weight: 5 },
      { term: "e-book", weight: 5 },
      { term: "curso", weight: 4 },
      { term: "low ticket", weight: 6 },
      { term: "low-ticket", weight: 6 },
      { term: "landing", weight: 5 },
      { term: "landing page", weight: 6 },
      { term: "pagina de captura", weight: 6 },
      { term: "infoproduto", weight: 5 },
      { term: "produto digital", weight: 6 },
      { term: "material pago", weight: 6 },
      { term: "monetizar", weight: 4 },
      { term: "pagina de vendas", weight: 5 },
      { term: "checkout", weight: 4 },
      { term: "oferta", weight: 3 },
      { term: "lancamento", weight: 4 },
      { term: "lead magnet", weight: 4 },
      { term: "mini curso", weight: 5 },
      { term: "minicurso", weight: 5 },
      { term: "template", weight: 3 },
      { term: "funil", weight: 3 },
      { term: "promessa", weight: 2 },
      { term: "guia pago", weight: 4 },
    ],
    defaultTags: ["produto-digital", "oferta", "lancamento"],
    baseScores: { effort: 3, cost: 2, potential: 5 },
  },
  {
    category: "Estudos",
    keywords: [
      { term: "python", weight: 5 },
      { term: "sql", weight: 5 },
      { term: "estudo", weight: 5 },
      { term: "estudar", weight: 5 },
      { term: "aula", weight: 5 },
      { term: "algoritmo", weight: 5 },
      { term: "algoritmos", weight: 5 },
      { term: "deque", weight: 6 },
      { term: "fila", weight: 4 },
      { term: "filas", weight: 4 },
      { term: "pilha", weight: 4 },
      { term: "pilhas", weight: 4 },
      { term: "tupla", weight: 5 },
      { term: "tuplas", weight: 5 },
      { term: "defaultdict", weight: 6 },
      { term: "counter", weight: 4 },
      { term: "hashabilidade", weight: 6 },
      { term: "estruturas de dados", weight: 6 },
      { term: "estrutura de dados", weight: 6 },
      { term: "exercicio", weight: 4 },
      { term: "exercicios", weight: 4 },
      { term: "revisar", weight: 3 },
      { term: "revisao", weight: 3 },
      { term: "pandas", weight: 5 },
      { term: "pyspark", weight: 5 },
      { term: "postgresql", weight: 4 },
      { term: "fastapi", weight: 4 },
      { term: "docker", weight: 4 },
      { term: "linux", weight: 4 },
      { term: "complexidade", weight: 4 },
      { term: "tech career", weight: 4 },
      { term: "banco de dados", weight: 4 },
    ],
    defaultTags: ["estudos", "fundamentos", "pratica"],
    baseScores: { effort: 3, cost: 1, potential: 4 },
  },
  {
    category: "Negócio",
    keywords: [
      { term: "cliente", weight: 5 },
      { term: "clientes", weight: 5 },
      { term: "vendas", weight: 5 },
      { term: "venda", weight: 4 },
      { term: "vender", weight: 4 },
      { term: "automacao", weight: 4 },
      { term: "negocio", weight: 5 },
      { term: "negocios", weight: 5 },
      { term: "comercial", weight: 5 },
      { term: "independencia digital", weight: 5 },
      { term: "brayan", weight: 4 },
      { term: "proposta", weight: 4 },
      { term: "orcamento", weight: 4 },
      { term: "prospeccao", weight: 5 },
      { term: "qualificar", weight: 3 },
      { term: "whatsapp", weight: 3 },
      { term: "crm", weight: 4 },
      { term: "contrato", weight: 4 },
      { term: "parceria", weight: 3 },
      { term: "faturamento", weight: 4 },
      { term: "receita", weight: 4 },
      { term: "servico", weight: 3 },
      { term: "agencia", weight: 4 },
      { term: "b2b", weight: 4 },
      { term: "webhook", weight: 3 },
    ],
    defaultTags: ["negocio", "execucao", "independencia-digital"],
    baseScores: { effort: 3, cost: 2, potential: 5 },
  },
  {
    category: "Pessoal",
    keywords: [
      { term: "treino", weight: 5 },
      { term: "treinar", weight: 5 },
      { term: "academia", weight: 5 },
      { term: "saude", weight: 5 },
      { term: "rotina", weight: 5 },
      { term: "sono", weight: 5 },
      { term: "dormir", weight: 4 },
      { term: "dieta", weight: 4 },
      { term: "alimentacao", weight: 4 },
      { term: "habito", weight: 4 },
      { term: "habitos", weight: 4 },
      { term: "corrida", weight: 4 },
      { term: "caminhada", weight: 4 },
      { term: "descanso", weight: 4 },
      { term: "energia", weight: 3 },
      { term: "bem-estar", weight: 4 },
      { term: "pomodoro", weight: 3 },
      { term: "agua", weight: 3 },
      { term: "meditacao", weight: 4 },
      { term: "leitura", weight: 3 },
      { term: "pessoal", weight: 4 },
    ],
    defaultTags: ["pessoal", "rotina", "consistencia"],
    baseScores: { effort: 2, cost: 1, potential: 4 },
  },
];

const TAG_SIGNALS: Array<{ match: string; tag: string }> = [
  { match: "tiktok", tag: "tiktok" },
  { match: "reels", tag: "reels" },
  { match: "instagram", tag: "instagram" },
  { match: "youtube", tag: "youtube" },
  { match: "shorts", tag: "shorts" },
  { match: "roteiro", tag: "roteiro" },
  { match: "video", tag: "video" },
  { match: "ebook", tag: "ebook" },
  { match: "e-book", tag: "ebook" },
  { match: "low ticket", tag: "low-ticket" },
  { match: "low-ticket", tag: "low-ticket" },
  { match: "landing", tag: "landing-page" },
  { match: "curso", tag: "curso" },
  { match: "python", tag: "python" },
  { match: "deque", tag: "deque" },
  { match: "fila", tag: "filas" },
  { match: "pilha", tag: "pilhas" },
  { match: "tupla", tag: "tuplas" },
  { match: "sql", tag: "sql" },
  { match: "algoritmo", tag: "algoritmos" },
  { match: "aula", tag: "aula" },
  { match: "automacao", tag: "automacao" },
  { match: "whatsapp", tag: "whatsapp" },
  { match: "vendas", tag: "vendas" },
  { match: "cliente", tag: "clientes" },
  { match: "comercial", tag: "comercial" },
  { match: "independencia digital", tag: "independencia-digital" },
  { match: "jarvis", tag: "jarvis" },
  { match: "ia", tag: "ia" },
  { match: "inteligencia artificial", tag: "ia" },
  { match: "treino", tag: "treino" },
  { match: "academia", tag: "academia" },
  { match: "saude", tag: "saude" },
  { match: "rotina", tag: "rotina" },
  { match: "sono", tag: "sono" },
  { match: "pomodoro", tag: "pomodoro" },
  { match: "brayan", tag: "brayan" },
];

const HIGH_PRIORITY_TERMS = [
  "urgente",
  "hoje",
  "amanha",
  "agora",
  "prazo",
  "prioridade",
  "fechar",
  "cliente",
  "vendas",
  "venda",
  "lancamento",
  "lancar",
  "low ticket",
  "low-ticket",
  "prova",
  "entrega",
  "receita",
  "critico",
];

const LOW_PRIORITY_TERMS = [
  "talvez",
  "depois",
  "um dia",
  "futuro",
  "curiosidade",
  "se der",
  "eventualmente",
  "sem pressa",
];

const HIGH_EFFORT_TERMS = [
  "completo",
  "plataforma",
  "sistema",
  "curso",
  "integracao",
  "arquitetura",
  "migracao",
  "varios",
  "30 videos",
  "funil",
  "crm",
];

const LOW_EFFORT_TERMS = [
  "rapido",
  "curto",
  "simples",
  "enxuto",
  "post",
  "enquete",
  "stories",
  "checklist",
  "anotar",
];

const HIGH_COST_TERMS = [
  "trafego pago",
  "anuncio",
  "ads",
  "contratar",
  "equipamento",
  "camera",
  "ferramenta paga",
  "assinatura",
  "servidor",
  "investir",
];

const HIGH_POTENTIAL_TERMS = [
  "vendas",
  "cliente",
  "low ticket",
  "low-ticket",
  "produto digital",
  "automacao",
  "independencia digital",
  "ia",
  "python",
  "sql",
  "viral",
  "audiencia",
  "receita",
  "escala",
];

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTerm(normalizedText: string, term: string): boolean {
  const escaped = escapeRegExp(term);
  const pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
  return pattern.test(normalizedText);
}

function clampScore(value: number): number {
  return Math.max(1, Math.min(5, Math.round(value)));
}

function capitalizeFirst(value: string): string {
  if (!value) {
    return value;
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function extractCleanTitle(rawText: string): string {
  const collapsedAll = rawText.replace(/\s+/g, " ").trim();
  const firstLine =
    rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? collapsedAll;

  const cleanCandidate = (source: string) =>
    source
      .replace(/^[-*•\d.)\s]+/, "")
      .replace(
        /^(ideia|tarefa|lembrete|anotar|nota|preciso|quero|tenho que|vou|fazer|criar uma ideia de)\s*[:,-]?\s*/i,
        "",
      )
      .replace(/\s+/g, " ")
      .replace(/[.;:,]+$/, "")
      .trim();

  let cleaned = cleanCandidate(firstLine);

  if (cleaned.length < 3) {
    cleaned = cleanCandidate(collapsedAll);
  }

  if (cleaned.length < 3) {
    cleaned = collapsedAll;
  }

  if (cleaned.length < 3) {
    cleaned = `Ideia: ${cleaned || "nova tarefa"}`;
  }

  if (cleaned.length > 110) {
    const sentenceEnd = cleaned.search(/[.!?]\s/);
    if (sentenceEnd >= 18 && sentenceEnd <= 110) {
      cleaned = cleaned.slice(0, sentenceEnd).trim();
    } else {
      const cut = cleaned.slice(0, 107);
      const lastSpace = cut.lastIndexOf(" ");
      cleaned = `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim()}…`;
    }
  }

  return capitalizeFirst(cleaned.slice(0, 160));
}

function extractTopicSnippet(title: string): string {
  const clean = title.replace(/…$/, "").trim();
  if (clean.length <= 58) {
    return clean;
  }
  const cut = clean.slice(0, 55);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim();
}

export function inferCategoryRule(
  text: string,
  preferredCategoryName?: string | null,
): CategoryRule {
  if (preferredCategoryName) {
    const normalizedPreferred = normalizeText(preferredCategoryName);
    const exact = CATEGORY_RULES.find(
      (rule) =>
        normalizeText(rule.category) === normalizedPreferred ||
        normalizeText(rule.category).includes(normalizedPreferred) ||
        normalizedPreferred.includes(normalizeText(rule.category)),
    );
    if (exact) {
      return exact;
    }
  }

  const normalized = normalizeText(text);
  let bestRule = CATEGORY_RULES[3]; // fallback: Negócio
  let bestScore = -1;

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (containsTerm(normalized, kw.term)) {
        score += kw.weight;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  if (bestScore <= 0) {
    return CATEGORY_RULES[3];
  }

  return bestRule;
}

function resolveAvailableCategoryName(
  canonical: CanonicalCategoryName,
  availableCategoryNames?: ReadonlyArray<string>,
): string {
  if (!availableCategoryNames || availableCategoryNames.length === 0) {
    return canonical;
  }

  const normalizedTarget = normalizeText(canonical);
  const matched = availableCategoryNames.find((name) => {
    const normalizedName = normalizeText(name);
    return (
      normalizedName === normalizedTarget ||
      normalizedName.includes(normalizedTarget) ||
      normalizedTarget.includes(normalizedName)
    );
  });

  return matched ?? canonical;
}

function inferPriority(normalizedText: string): CardPriority {
  if (LOW_PRIORITY_TERMS.some((term) => containsTerm(normalizedText, term))) {
    return "LOW";
  }

  const highMatches = HIGH_PRIORITY_TERMS.filter((term) =>
    containsTerm(normalizedText, term),
  ).length;
  if (highMatches >= 1) {
    return "HIGH";
  }

  return "MEDIUM";
}

function extractTags(normalizedText: string, rule: CategoryRule): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();

  for (const signal of TAG_SIGNALS) {
    if (tags.length >= 4) {
      break;
    }
    if (
      containsTerm(normalizedText, signal.match) &&
      !seen.has(signal.tag)
    ) {
      seen.add(signal.tag);
      tags.push(signal.tag);
    }
  }

  for (const fallbackTag of rule.defaultTags) {
    if (tags.length >= 3) {
      break;
    }
    if (!seen.has(fallbackTag)) {
      seen.add(fallbackTag);
      tags.push(fallbackTag);
    }
  }

  // Ensure at least 2 distinct tags
  if (tags.length < 2) {
    for (const fallbackTag of ["jarvis", "acao"]) {
      if (!seen.has(fallbackTag)) {
        seen.add(fallbackTag);
        tags.push(fallbackTag);
      }
      if (tags.length >= 2) {
        break;
      }
    }
  }

  return tags.slice(0, 4);
}

function inferScores(
  normalizedText: string,
  rule: CategoryRule,
): { effort: number; cost: number; potential: number } {
  let { effort, cost, potential } = rule.baseScores;

  if (HIGH_EFFORT_TERMS.some((term) => containsTerm(normalizedText, term))) {
    effort += 1;
  }
  if (LOW_EFFORT_TERMS.some((term) => containsTerm(normalizedText, term))) {
    effort -= 1;
  }

  if (HIGH_COST_TERMS.some((term) => containsTerm(normalizedText, term))) {
    cost += 2;
  }
  if (
    containsTerm(normalizedText, "gratis") ||
    containsTerm(normalizedText, "gratuito") ||
    containsTerm(normalizedText, "organico")
  ) {
    cost -= 1;
  }

  if (HIGH_POTENTIAL_TERMS.some((term) => containsTerm(normalizedText, term))) {
    potential += 1;
  }

  return {
    effort: clampScore(effort),
    cost: clampScore(cost),
    potential: clampScore(potential),
  };
}

function buildStepsForCategory(
  category: CanonicalCategoryName,
  topic: string,
  existingTaskTitles: ReadonlyArray<string> = [],
): [string, string, string] {
  const existingNormalized = new Set(
    existingTaskTitles.map((item) => normalizeText(item.trim())),
  );

  const candidatesByCategory: Record<CanonicalCategoryName, string[]> = {
    "Conteúdo/Vídeo": [
      `Escrever gancho de 3 segundos e roteiro enxuto para "${topic}"`,
      `Gravar o vídeo em formato vertical mostrando o passo prático principal`,
      `Editar cortes dinâmicos, legendar e publicar com chamada para ação clara`,
      `Analisar retenção dos primeiros segundos e comentários para o próximo vídeo`,
    ],
    "Produto Digital": [
      `Definir promessa principal, público-alvo e preço de entrada para "${topic}"`,
      `Validar a dor real com 5 a 10 pessoas ou enquete antes de produzir tudo`,
      `Estruturar página de oferta simples e colocar o primeiro teste de conversão no ar`,
      `Coletar feedback dos primeiros interessados e ajustar bônus ou entrega`,
    ],
    Estudos: [
      `Revisar conceitos-chave de "${topic}" em um bloco Pomodoro de 30 minutos`,
      `Implementar 2 exercícios práticos em código cobrindo casos extremos`,
      `Documentar aprendizados, dúvidas e erros comuns para revisão espaçada`,
      `Refatorar a solução comparando legibilidade e complexidade do algoritmo`,
    ],
    Negócio: [
      `Mapear o fluxo atual e o principal gargalo comercial de "${topic}"`,
      `Montar versão mínima funcional para testar com 1 cliente ou caso real`,
      `Medir impacto em tempo economizado ou vendas e padronizar a entrega`,
      `Documentar o processo para escalar a operação com previsibilidade`,
    ],
    Pessoal: [
      `Definir horário fixo e meta mínima viável diária para "${topic}"`,
      `Preparar o ambiente com antecedência para eliminar atrito na execução`,
      `Registrar consistência por 7 dias seguidos e ajustar a rotina no fim da semana`,
      `Avaliar impacto na energia diária e consolidar o hábito no calendário`,
    ],
  };

  const pool = candidatesByCategory[category];
  const selected: string[] = [];

  for (const candidate of pool) {
    if (selected.length === 3) {
      break;
    }
    const clean = candidate.slice(0, 200);
    if (!existingNormalized.has(normalizeText(clean))) {
      selected.push(clean);
    }
  }

  // Fallback if all 3 collided with existing tasks
  let suffix = 1;
  while (selected.length < 3) {
    const base = pool[selected.length] ?? `Executar próximo passo de "${topic}"`;
    const candidate = `${base} (ciclo ${suffix})`.slice(0, 200);
    if (!selected.includes(candidate)) {
      selected.push(candidate);
    }
    suffix += 1;
  }

  return [selected[0], selected[1], selected[2]];
}

function buildDescription(
  rawText: string,
  category: CanonicalCategoryName,
  priority: CardPriority,
): string {
  const cleanRaw = rawText.replace(/\s+/g, " ").trim();
  const focusByCategory: Record<CanonicalCategoryName, string> = {
    "Conteúdo/Vídeo":
      "Foco em retenção inicial, clareza visual e publicação rápida para manter consistência.",
    "Produto Digital":
      "Foco em validação enxuta da dor e oferta objetiva antes de investir tempo pesado em produção.",
    Estudos:
      "Foco em prática deliberada com código real, casos extremos e consolidação de fundamentos.",
    Negócio:
      "Foco em retorno mensurável, eficiência operacional e validação rápida com demanda real.",
    Pessoal:
      "Foco em constância sustentável com baixo atrito e acompanhamento semanal.",
  };

  const priorityNote =
    priority === "HIGH"
      ? "Prioridade alta: atacar no próximo bloco disponível."
      : priority === "LOW"
        ? "Prioridade baixa: manter no backlog para quando houver folga."
        : "Prioridade média: encaixar no plano tático da semana.";

  const composed = `${cleanRaw}\n\nDiretriz JARVIS: ${focusByCategory[category]} ${priorityNote}`;
  return composed.slice(0, 2000);
}

function buildTacticalSummary(
  category: CanonicalCategoryName,
  scores: { effort: number; cost: number; potential: number },
): string {
  const roiLabel =
    scores.potential >= 4 && scores.effort <= 3
      ? "Ótima relação retorno/esforço para executar em ciclo curto."
      : scores.potential >= 4
        ? "Alto potencial estratégico; quebre em entregas pequenas para manter tração."
        : "Escopo controlado; execute de forma enxuta sem desviar dos objetivos principais.";

  const costLabel =
    scores.cost <= 2
      ? "Custo inicial baixo, permitindo validar rápido sem travar caixa."
      : "Exige atenção ao investimento; valide demanda antes de comprometer orçamento.";

  return `Classificada em ${category} (Potencial ${scores.potential}/5, Esforço ${scores.effort}/5, Custo ${scores.cost}/5). ${roiLabel} ${costLabel}`;
}

export function organizeIdeaHeuristic(
  rawText: string,
  options?: {
    availableCategoryNames?: ReadonlyArray<string>;
    preferredCategoryName?: string | null;
    preferredPriority?: CardPriority;
  },
): StructuredIdeaOutput {
  const trimmed = rawText.trim();
  const normalized = normalizeText(trimmed);
  const rule = inferCategoryRule(trimmed, options?.preferredCategoryName);
  const title = extractCleanTitle(trimmed);
  const topic = extractTopicSnippet(title);
  const priority = options?.preferredPriority ?? inferPriority(normalized);
  const tags = extractTags(normalized, rule);
  const scores = inferScores(normalized, rule);
  const nextSteps = buildStepsForCategory(rule.category, topic);
  const description = buildDescription(trimmed, rule.category, priority);
  const summary = buildTacticalSummary(rule.category, scores);

  return {
    title,
    description,
    categoryName: resolveAvailableCategoryName(
      rule.category,
      options?.availableCategoryNames,
    ),
    priority,
    tags,
    nextSteps,
    summary,
    effort: scores.effort,
    cost: scores.cost,
    potential: scores.potential,
  };
}

const CONNECTOR_SPLIT_REGEX =
  /\s*(?:;+|(?:,\s*|\.\s+|\s+)(?:outra ideia(?:\s+(?:[eé]|seria))?|outro ponto(?:\s+[eé])?|al[eé]m disso|tamb[eé]m\s+(?:preciso|quero|vou|tenho que)|e\s+tamb[eé]m|tamb[eé]m(?=\s+[a-záàâãéèêíïóôõöúç])|por fim|em paralelo)[:,]?\s+)/i;

export function splitBrainDumpSegments(rawText: string): string[] {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return [];
  }

  // 1. Split by line breaks or explicit bullet markers
  const lineParts = trimmed
    .split(/\r?\n+/)
    .map((part) => part.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((part) => part.length >= 6);

  let segments = lineParts;

  // 2. If it came as a single paragraph or few long lines, split by semicolons, connectors or sentences
  if (segments.length <= 1) {
    const base = segments[0] ?? trimmed;
    const bySemicolonOrConnector = base
      .split(CONNECTOR_SPLIT_REGEX)
      .map((part) => part.replace(/^[-*•,.\s]+/, "").trim())
      .filter((part) => part.length >= 8);

    if (bySemicolonOrConnector.length >= 2) {
      segments = bySemicolonOrConnector;
    } else {
      const bySentence = base
        .split(/(?<=[.!?])\s+(?=[A-ZÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇ0-9])/)
        .map((part) => part.trim())
        .filter((part) => part.length >= 12);

      if (bySentence.length >= 2) {
        segments = bySentence;
      } else {
        segments = [base];
      }
    }
  } else {
    // Also split any individual long line containing explicit connectors like "outra ideia"
    const expanded: string[] = [];
    for (const line of segments) {
      if (line.length > 90) {
        const sub = line
          .split(CONNECTOR_SPLIT_REGEX)
          .map((part) => part.trim())
          .filter((part) => part.length >= 8);
        expanded.push(...(sub.length > 1 ? sub : [line]));
      } else {
        expanded.push(line);
      }
    }
    segments = expanded;
  }

  // Deduplicate normalized segments and cap at 6 ideas
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const segment of segments) {
    const key = normalizeText(segment);
    if (key.length >= 5 && !seen.has(key)) {
      seen.add(key);
      unique.push(segment);
    }
    if (unique.length >= 6) {
      break;
    }
  }

  return unique.length > 0 ? unique : [trimmed];
}

export function processBrainDumpHeuristic(
  rawText: string,
  options?: {
    availableCategoryNames?: ReadonlyArray<string>;
  },
): BrainDumpOutput {
  const segments = splitBrainDumpSegments(rawText);
  const ideas = segments.map((segment) =>
    organizeIdeaHeuristic(segment, {
      availableCategoryNames: options?.availableCategoryNames,
    }),
  );

  return {
    ideas: ideas.slice(0, 6),
  };
}

export interface CardAnalysisContext {
  title: string;
  description: string;
  categoryName?: string | null;
  tags?: ReadonlyArray<string>;
  existingTaskTitles?: ReadonlyArray<string>;
}

export function analyzeCardHeuristic(
  context: CardAnalysisContext,
): CardAnalysisOutput {
  const combinedText = [
    context.title,
    context.description,
    context.categoryName ?? "",
    ...(context.tags ?? []),
  ]
    .filter(Boolean)
    .join(" ");

  const normalized = normalizeText(combinedText);
  const rule = inferCategoryRule(combinedText, context.categoryName);
  const scores = inferScores(normalized, rule);
  const topic = extractTopicSnippet(context.title);
  const suggestedSteps = buildStepsForCategory(
    rule.category,
    topic,
    context.existingTaskTitles ?? [],
  );
  const summary = buildTacticalSummary(rule.category, scores);

  return {
    summary,
    effort: scores.effort,
    cost: scores.cost,
    potential: scores.potential,
    suggestedSteps,
  };
}
