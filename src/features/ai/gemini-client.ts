import type { ZodType } from "zod";
import {
  brainDumpOutputSchema,
  cardAnalysisOutputSchema,
  structuredIdeaOutputSchema,
  type BrainDumpOutput,
  type CardAnalysisOutput,
  type StructuredIdeaOutput,
} from "./schemas";

export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
export const GEMINI_TIMEOUT_MS = 15_000;
const GEMINI_API_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export type GeminiCallResult<T> =
  | { ok: true; data: T; source: "GEMINI" }
  | { ok: false; reason: string };

export function getGeminiConfiguration(): {
  apiKey: string | null;
  model: string;
} {
  const rawKey = process.env.GEMINI_API_KEY?.trim();
  const rawModel = process.env.GEMINI_MODEL?.trim();

  return {
    apiKey: rawKey && rawKey.length > 0 ? rawKey : null,
    model: rawModel && rawModel.length > 0 ? rawModel : DEFAULT_GEMINI_MODEL,
  };
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function callGeminiJson<T>(options: {
  systemPrompt: string;
  userPrompt: string;
  schema: ZodType<T>;
  timeoutMs?: number;
}): Promise<GeminiCallResult<T>> {
  const { apiKey, model } = getGeminiConfiguration();
  if (!apiKey) {
    return { ok: false, reason: "GEMINI_API_KEY não configurada" };
  }

  const endpoint = `${GEMINI_API_BASE_URL}/${encodeURIComponent(model)}:generateContent`;
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? GEMINI_TIMEOUT_MS,
  );

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: options.systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: options.userPrompt }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        reason: `Gemini API respondeu com status HTTP ${response.status}`,
      };
    }

    const payload = (await response.json()) as GeminiApiResponse;
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText || typeof rawText !== "string") {
      return {
        ok: false,
        reason: "Resposta da Gemini API sem conteúdo textual",
      };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripMarkdownFences(rawText));
    } catch {
      return {
        ok: false,
        reason: "Resposta da Gemini API não contém JSON válido",
      };
    }

    const validated = options.schema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        reason: "Saída da Gemini API falhou na validação de schema",
      };
    }

    return {
      ok: true,
      data: validated.data,
      source: "GEMINI",
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return {
        ok: false,
        reason: "Tempo limite excedido ao consultar a Gemini API",
      };
    }

    return {
      ok: false,
      reason: "Falha de rede ao consultar a Gemini API",
    };
  } finally {
    clearTimeout(timeout);
  }
}

const SYSTEM_PROMPT_BASE = [
  "Você é o JARVIS, copiloto tático em português do Brasil (pt-BR) do Elias (jovem empreendedor digital e estudante de Engenharia de Dados/Software).",
  "Responda SEMPRE em JSON puro seguindo exatamente o contrato solicitado, sem comentários, sem texto fora do JSON.",
  "Use linguagem direta, prática e acionável em pt-BR.",
  "Notas de effort, cost e potential devem ser números inteiros de 1 a 5 (1 = muito baixo, 5 = muito alto).",
].join(" ");

export async function generateStructuredIdeaWithGemini(options: {
  rawText: string;
  availableCategories: ReadonlyArray<string>;
}): Promise<GeminiCallResult<StructuredIdeaOutput>> {
  const categoriesList =
    options.availableCategories.length > 0
      ? options.availableCategories.join(", ")
      : "Conteúdo/Vídeo, Produto Digital, Estudos, Negócio, Pessoal";

  const userPrompt = [
    `Estruture a ideia abaixo em um cartão acionável de Kanban.`,
    `Categorias disponíveis (escolha exatamente uma delas): ${categoriesList}.`,
    `Retorne JSON com as chaves exatas:`,
    `{"title": string (3..160), "description": string (10..2000), "categoryName": string, "priority": "LOW" | "MEDIUM" | "HIGH", "tags": string[] (2..4 tags curtas lowercase sem #), "nextSteps": [string, string, string] (3 passos distintos e acionáveis), "summary": string (resumo tático de 1-2 frases), "effort": 1..5, "cost": 1..5, "potential": 1..5}`,
    `Ideia bruta: """${options.rawText}"""`,
  ].join("\n");

  return callGeminiJson({
    systemPrompt: SYSTEM_PROMPT_BASE,
    userPrompt,
    schema: structuredIdeaOutputSchema,
  });
}

export async function generateBrainDumpWithGemini(options: {
  rawText: string;
  availableCategories: ReadonlyArray<string>;
}): Promise<GeminiCallResult<BrainDumpOutput>> {
  const categoriesList =
    options.availableCategories.length > 0
      ? options.availableCategories.join(", ")
      : "Conteúdo/Vídeo, Produto Digital, Estudos, Negócio, Pessoal";

  const userPrompt = [
    `Separe o despejo de ideias abaixo em 1 a 6 ideias distintas e bem estruturadas.`,
    `Categorias disponíveis (escolha exatamente uma por ideia): ${categoriesList}.`,
    `Retorne JSON no formato exato:`,
    `{"ideas": [{"title": string (3..160), "description": string (10..2000), "categoryName": string, "priority": "LOW" | "MEDIUM" | "HIGH", "tags": string[] (2..4 tags curtas lowercase sem #), "nextSteps": [string, string, string] (3 passos distintos e acionáveis), "summary": string, "effort": 1..5, "cost": 1..5, "potential": 1..5}]}`,
    `Texto do despejo: """${options.rawText}"""`,
  ].join("\n");

  return callGeminiJson({
    systemPrompt: SYSTEM_PROMPT_BASE,
    userPrompt,
    schema: brainDumpOutputSchema,
  });
}

export async function analyzeCardWithGemini(options: {
  title: string;
  description: string;
  categoryName: string | null;
  tags: ReadonlyArray<string>;
  existingTaskTitles: ReadonlyArray<string>;
}): Promise<GeminiCallResult<CardAnalysisOutput>> {
  const userPrompt = [
    `Analise o cartão abaixo e retorne uma avaliação tática em pt-BR.`,
    `Evite repetir passos que já estão no checklist atual.`,
    `Retorne JSON no formato exato:`,
    `{"summary": string (1-2 frases táticas), "effort": 1..5, "cost": 1..5, "potential": 1..5, "suggestedSteps": [string, string, string] (3 passos distintos e acionáveis)}`,
    `Título: ${options.title}`,
    `Descrição: ${options.description || "(sem descrição)"}`,
    `Categoria: ${options.categoryName ?? "Sem categoria"}`,
    `Tags: ${options.tags.length > 0 ? options.tags.join(", ") : "(nenhuma)"}`,
    `Checklist atual: ${options.existingTaskTitles.length > 0 ? options.existingTaskTitles.join(" | ") : "(vazio)"}`,
  ].join("\n");

  return callGeminiJson({
    systemPrompt: SYSTEM_PROMPT_BASE,
    userPrompt,
    schema: cardAnalysisOutputSchema,
  });
}
