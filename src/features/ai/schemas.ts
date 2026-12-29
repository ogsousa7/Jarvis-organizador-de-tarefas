import { z } from "zod";
import { cardPrioritySchema } from "@/features/cards/schemas";

export const AI_SOURCES = ["GEMINI", "HEURISTIC"] as const;

export const aiSourceSchema = z.enum(AI_SOURCES, {
  error: "Fonte de IA inválida. Use GEMINI ou HEURISTIC",
});

export const aiScoreSchema = z
  .number({ error: "A pontuação deve ser um número" })
  .int("A pontuação deve ser um número inteiro")
  .min(1, "A pontuação mínima é 1")
  .max(5, "A pontuação máxima é 5");

export const aiTagSchema = z
  .string({ error: "Tag inválida" })
  .trim()
  .transform((value) =>
    value
      .replace(/^#+/, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-"),
  )
  .pipe(
    z
      .string()
      .min(1, "A tag não pode ser vazia")
      .max(40, "A tag deve ter no máximo 40 caracteres"),
  );

export const aiSuggestedStepSchema = z
  .string({ error: "O passo sugerido deve ser um texto" })
  .trim()
  .min(4, "O passo sugerido deve ter pelo menos 4 caracteres")
  .max(200, "O passo sugerido deve ter no máximo 200 caracteres");

export const organizeIdeaInputSchema = z.object({
  rawText: z
    .string({ error: "Descreva a ideia para o JARVIS organizar" })
    .trim()
    .min(3, "Descreva a ideia com pelo menos 3 caracteres")
    .max(2000, "O texto da ideia deve ter no máximo 2000 caracteres"),
  categoryId: z.string().trim().min(1).nullable().optional(),
  priority: cardPrioritySchema.optional(),
  goalId: z.string().trim().min(1).nullable().optional(),
});

export const brainDumpInputSchema = z.object({
  rawText: z
    .string({ error: "Informe o texto do despejo de ideias" })
    .trim()
    .min(10, "Escreva ou cole pelo menos 10 caracteres para processar o despejo")
    .max(6000, "O despejo de ideias deve ter no máximo 6000 caracteres"),
});

export const structuredIdeaOutputSchema = z.object({
  title: z
    .string({ error: "Título estruturado inválido" })
    .trim()
    .min(3, "O título deve ter pelo menos 3 caracteres")
    .max(160, "O título deve ter no máximo 160 caracteres"),
  description: z
    .string({ error: "Descrição estruturada inválida" })
    .trim()
    .min(10, "A descrição deve ter pelo menos 10 caracteres")
    .max(2000, "A descrição deve ter no máximo 2000 caracteres"),
  categoryName: z
    .string({ error: "Categoria estruturada inválida" })
    .trim()
    .min(1, "A categoria é obrigatória")
    .max(60, "A categoria deve ter no máximo 60 caracteres"),
  priority: cardPrioritySchema,
  tags: z
    .array(aiTagSchema)
    .min(2, "Informe ao menos 2 tags")
    .max(4, "Informe no máximo 4 tags")
    .transform((tags) => Array.from(new Set(tags)))
    .refine((tags) => tags.length >= 2, {
      message: "Informe ao menos 2 tags distintas",
    }),
  nextSteps: z
    .array(aiSuggestedStepSchema)
    .min(3, "Informe 3 próximos passos acionáveis")
    .max(3, "Informe no máximo 3 próximos passos acionáveis"),
  summary: z
    .string({ error: "Resumo tático inválido" })
    .trim()
    .min(10, "O resumo tático deve ter pelo menos 10 caracteres")
    .max(600, "O resumo tático deve ter no máximo 600 caracteres"),
  effort: aiScoreSchema,
  cost: aiScoreSchema,
  potential: aiScoreSchema,
});

export const brainDumpOutputSchema = z.object({
  ideas: z
    .array(structuredIdeaOutputSchema)
    .min(1, "O despejo deve gerar pelo menos 1 ideia")
    .max(6, "O despejo deve gerar no máximo 6 ideias"),
});

export const cardAnalysisOutputSchema = z.object({
  summary: z
    .string({ error: "Resumo tático inválido" })
    .trim()
    .min(10, "O resumo tático deve ter pelo menos 10 caracteres")
    .max(600, "O resumo tático deve ter no máximo 600 caracteres"),
  effort: aiScoreSchema,
  cost: aiScoreSchema,
  potential: aiScoreSchema,
  suggestedSteps: z
    .array(aiSuggestedStepSchema)
    .min(3, "A análise deve sugerir 3 passos acionáveis")
    .max(3, "A análise deve sugerir no máximo 3 passos acionáveis"),
});

export type AiSource = z.infer<typeof aiSourceSchema>;
export type OrganizeIdeaInput = z.infer<typeof organizeIdeaInputSchema>;
export type BrainDumpInput = z.infer<typeof brainDumpInputSchema>;
export type StructuredIdeaOutput = z.infer<typeof structuredIdeaOutputSchema>;
export type BrainDumpOutput = z.infer<typeof brainDumpOutputSchema>;
export type CardAnalysisOutput = z.infer<typeof cardAnalysisOutputSchema>;

export interface AiStatusDTO {
  configured: boolean;
  provider: AiSource;
  model: string;
}
