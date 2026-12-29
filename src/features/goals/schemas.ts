import { z } from "zod";

export const GOAL_STATUSES = ["ACTIVE", "COMPLETED", "PAUSED"] as const;

export const goalStatusSchema = z.enum(GOAL_STATUSES, {
  error: "Status inválido. Use ACTIVE, COMPLETED ou PAUSED",
});

const ISO_DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/;

function isValidCalendarDate(
  year: number,
  month: number,
  day: number,
): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

function parseStrictIsoDate(value: string): Date | null {
  const dateOnlyMatch = ISO_DATE_ONLY_REGEX.exec(value);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    if (!isValidCalendarDate(year, month, day)) {
      return null;
    }
    return new Date(Date.UTC(year, month - 1, day));
  }

  const dateTimeMatch = ISO_DATETIME_REGEX.exec(value);
  if (!dateTimeMatch) {
    return null;
  }

  const year = Number(dateTimeMatch[1]);
  const month = Number(dateTimeMatch[2]);
  const day = Number(dateTimeMatch[3]);
  const hour = Number(dateTimeMatch[4]);
  const minute = Number(dateTimeMatch[5]);
  const second = dateTimeMatch[6] !== undefined ? Number(dateTimeMatch[6]) : 0;

  if (
    !isValidCalendarDate(year, month, day) ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const targetDateSchema = z
  .union([z.date(), z.string().trim().min(1, "Data alvo inválida"), z.null()])
  .transform((value, ctx): Date | null => {
    if (value === null) {
      return null;
    }
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) {
        ctx.addIssue({
          code: "custom",
          message: "Data alvo inválida",
        });
        return z.NEVER;
      }
      return value;
    }

    const parsed = parseStrictIsoDate(value);
    if (!parsed) {
      ctx.addIssue({
        code: "custom",
        message: "Data alvo inválida. Use o formato YYYY-MM-DD ou ISO 8601",
      });
      return z.NEVER;
    }
    return parsed;
  });

export const createGoalSchema = z.object({
  title: z
    .string({ error: "O título do objetivo é obrigatório" })
    .trim()
    .min(1, "O título do objetivo é obrigatório")
    .max(120, "O título do objetivo deve ter no máximo 120 caracteres"),
  description: z
    .string()
    .trim()
    .max(1000, "A descrição deve ter no máximo 1000 caracteres")
    .nullable()
    .optional(),
  targetDate: targetDateSchema.optional(),
  status: goalStatusSchema.optional().default("ACTIVE"),
});

export const updateGoalSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "O título do objetivo é obrigatório")
      .max(120, "O título do objetivo deve ter no máximo 120 caracteres")
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, "A descrição deve ter no máximo 1000 caracteres")
      .nullable()
      .optional(),
    targetDate: targetDateSchema.optional(),
    status: goalStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar",
  });

export type GoalStatus = z.infer<typeof goalStatusSchema>;
export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
