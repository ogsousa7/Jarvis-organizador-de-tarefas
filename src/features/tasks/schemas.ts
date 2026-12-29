import { z } from "zod";

export const createTaskSchema = z.object({
  title: z
    .string({ error: "O título da tarefa é obrigatório" })
    .trim()
    .min(1, "O título da tarefa é obrigatório")
    .max(200, "O título da tarefa deve ter no máximo 200 caracteres"),
  done: z.boolean().optional().default(false),
  position: z
    .number({ error: "A posição deve ser um número" })
    .int("A posição deve ser um número inteiro")
    .min(0, "A posição não pode ser negativa")
    .optional(),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "O título da tarefa é obrigatório")
      .max(200, "O título da tarefa deve ter no máximo 200 caracteres")
      .optional(),
    done: z.boolean().optional(),
    position: z
      .number({ error: "A posição deve ser um número" })
      .int("A posição deve ser um número inteiro")
      .min(0, "A posição não pode ser negativa")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar",
  });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
