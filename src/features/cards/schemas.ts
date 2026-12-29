import { z } from "zod";

export const CARD_STATUSES = [
  "IDEA",
  "VALIDATING",
  "IN_PROGRESS",
  "DONE",
] as const;

export const CARD_PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

export const cardStatusSchema = z.enum(CARD_STATUSES, {
  error: "Status inválido. Use IDEA, VALIDATING, IN_PROGRESS ou DONE",
});

export const cardPrioritySchema = z.enum(CARD_PRIORITIES, {
  error: "Prioridade inválida. Use LOW, MEDIUM ou HIGH",
});

const tagNameSchema = z
  .string()
  .trim()
  .min(1, "O nome da tag não pode ser vazio")
  .max(40, "A tag deve ter no máximo 40 caracteres");

const initialTaskSchema = z.object({
  title: z
    .string({ error: "O título da tarefa é obrigatório" })
    .trim()
    .min(1, "O título da tarefa é obrigatório")
    .max(200, "O título da tarefa deve ter no máximo 200 caracteres"),
  done: z.boolean().optional().default(false),
});

export function normalizeTagNames(tags: ReadonlyArray<string>): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const raw of tags) {
    const clean = raw.trim().toLowerCase();
    if (clean.length > 0 && !seen.has(clean)) {
      seen.add(clean);
      normalized.push(clean);
    }
  }

  return normalized;
}

export const createCardSchema = z.object({
  title: z
    .string({ error: "O título do cartão é obrigatório" })
    .trim()
    .min(1, "O título do cartão é obrigatório")
    .max(160, "O título do cartão deve ter no máximo 160 caracteres"),
  description: z
    .string()
    .max(5000, "A descrição deve ter no máximo 5000 caracteres")
    .optional()
    .default(""),
  status: cardStatusSchema.optional().default("IDEA"),
  priority: cardPrioritySchema.optional().default("MEDIUM"),
  position: z
    .number({ error: "A posição deve ser um número" })
    .int("A posição deve ser um número inteiro")
    .min(0, "A posição não pode ser negativa")
    .optional(),
  categoryId: z.string().trim().min(1).nullable().optional(),
  goalId: z.string().trim().min(1).nullable().optional(),
  tags: z
    .array(tagNameSchema)
    .max(20, "Um cartão pode ter no máximo 20 tags")
    .optional()
    .default([]),
  tasks: z
    .array(initialTaskSchema)
    .max(50, "Um cartão pode ter no máximo 50 tarefas iniciais")
    .optional(),
});

export const updateCardSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "O título do cartão é obrigatório")
      .max(160, "O título do cartão deve ter no máximo 160 caracteres")
      .optional(),
    description: z
      .string()
      .max(5000, "A descrição deve ter no máximo 5000 caracteres")
      .optional(),
    status: cardStatusSchema.optional(),
    priority: cardPrioritySchema.optional(),
    position: z
      .number({ error: "A posição deve ser um número" })
      .int("A posição deve ser um número inteiro")
      .min(0, "A posição não pode ser negativa")
      .optional(),
    categoryId: z.string().trim().min(1).nullable().optional(),
    goalId: z.string().trim().min(1).nullable().optional(),
    tags: z
      .array(tagNameSchema)
      .max(20, "Um cartão pode ter no máximo 20 tags")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar",
  });

export const cardFiltersSchema = z.object({
  search: z
    .string()
    .trim()
    .min(1)
    .max(200, "A busca deve ter no máximo 200 caracteres")
    .optional(),
  categoryId: z.string().trim().min(1).optional(),
  goalId: z.string().trim().min(1).optional(),
  tag: z.string().trim().min(1).optional(),
  status: cardStatusSchema.optional(),
});

export type CardStatus = z.infer<typeof cardStatusSchema>;
export type CardPriority = z.infer<typeof cardPrioritySchema>;
export type CreateCardInput = z.infer<typeof createCardSchema>;
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
export type CardFilters = z.infer<typeof cardFiltersSchema>;
