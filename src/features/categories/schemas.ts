import { z } from "zod";

const hexColorRegex = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugifyCategoryName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const createCategorySchema = z.object({
  name: z
    .string({ error: "O nome da categoria é obrigatório" })
    .trim()
    .min(1, "O nome da categoria é obrigatório")
    .max(60, "O nome da categoria deve ter no máximo 60 caracteres"),
  slug: z
    .string()
    .trim()
    .min(1, "O slug não pode ser vazio")
    .max(60, "O slug deve ter no máximo 60 caracteres")
    .regex(
      slugRegex,
      "O slug deve conter apenas letras minúsculas, números e hífens",
    )
    .optional(),
  color: z
    .string({ error: "A cor da categoria é obrigatória" })
    .trim()
    .regex(hexColorRegex, "Informe uma cor hexadecimal válida (ex.: #3B82F6)"),
});

export const updateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "O nome da categoria é obrigatório")
      .max(60, "O nome da categoria deve ter no máximo 60 caracteres")
      .optional(),
    slug: z
      .string()
      .trim()
      .min(1, "O slug não pode ser vazio")
      .max(60, "O slug deve ter no máximo 60 caracteres")
      .regex(
        slugRegex,
        "O slug deve conter apenas letras minúsculas, números e hífens",
      )
      .optional(),
    color: z
      .string()
      .trim()
      .regex(hexColorRegex, "Informe uma cor hexadecimal válida (ex.: #3B82F6)")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar",
  });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
