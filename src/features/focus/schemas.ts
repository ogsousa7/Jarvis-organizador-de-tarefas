import { z } from "zod";

export const FOCUS_MODES = ["FOCUS", "SHORT_BREAK", "LONG_BREAK"] as const;
export const FOCUS_STATUSES = ["COMPLETED", "CANCELLED"] as const;

export const focusModeSchema = z.enum(FOCUS_MODES, {
  error: "Modo inválido. Use FOCUS, SHORT_BREAK ou LONG_BREAK",
});

export const focusStatusSchema = z.enum(FOCUS_STATUSES, {
  error: "Status inválido. Use COMPLETED ou CANCELLED",
});

const ISO_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2}))?$/;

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

function parseStrictIsoDateTime(value: string): Date | null {
  const match = ISO_DATETIME_REGEX.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] !== undefined ? Number(match[4]) : 0;
  const minute = match[5] !== undefined ? Number(match[5]) : 0;
  const second = match[6] !== undefined ? Number(match[6]) : 0;

  if (
    !isValidCalendarDate(year, month, day) ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return null;
  }

  const parsed = match[4] !== undefined ? new Date(value) : new Date(Date.UTC(year, month - 1, day));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const dateTimeSchema = z
  .union([z.date(), z.string().trim().min(1, "Data inválida")])
  .transform((value, ctx): Date => {
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) {
        ctx.addIssue({
          code: "custom",
          message: "Data inválida",
        });
        return z.NEVER;
      }
      return value;
    }

    const parsed = parseStrictIsoDateTime(value);
    if (!parsed) {
      ctx.addIssue({
        code: "custom",
        message: "Data inválida. Use formato ISO 8601",
      });
      return z.NEVER;
    }
    return parsed;
  });

const nullableDateTimeSchema = z
  .union([z.date(), z.string().trim().min(1, "Data inválida"), z.null()])
  .transform((value, ctx): Date | null => {
    if (value === null) {
      return null;
    }
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) {
        ctx.addIssue({
          code: "custom",
          message: "Data inválida",
        });
        return z.NEVER;
      }
      return value;
    }

    const parsed = parseStrictIsoDateTime(value);
    if (!parsed) {
      ctx.addIssue({
        code: "custom",
        message: "Data inválida. Use formato ISO 8601",
      });
      return z.NEVER;
    }
    return parsed;
  });

const plannedMinutesSchema = z
  .number({ error: "A duração planejada deve ser um número inteiro" })
  .int("A duração planejada deve ser um número inteiro")
  .min(1, "A duração planejada deve ser de pelo menos 1 minuto")
  .max(180, "A duração planejada deve ser de no máximo 180 minutos");

const completedMinutesSchema = z
  .number({ error: "Os minutos concluídos devem ser um número inteiro" })
  .int("Os minutos concluídos devem ser um número inteiro")
  .min(0, "Os minutos concluídos não podem ser negativos")
  .max(180, "Os minutos concluídos devem ser de no máximo 180 minutos");

const notesSchema = z
  .string({ error: "As anotações devem ser um texto" })
  .trim()
  .max(500, "As anotações devem ter no máximo 500 caracteres");

const cardIdSchema = z
  .string({ error: "ID do cartão inválido" })
  .trim()
  .min(1, "ID do cartão inválido")
  .nullable();

export const createFocusSessionSchema = z.object({
  cardId: cardIdSchema.optional().default(null),
  mode: focusModeSchema.optional().default("FOCUS"),
  plannedMinutes: plannedMinutesSchema.optional().default(30),
  completedMinutes: completedMinutesSchema,
  status: focusStatusSchema.optional().default("COMPLETED"),
  notes: notesSchema.optional().default(""),
  startedAt: dateTimeSchema.optional(),
  completedAt: nullableDateTimeSchema.optional(),
});

export const updateFocusSessionSchema = z
  .object({
    cardId: cardIdSchema.optional(),
    mode: focusModeSchema.optional(),
    plannedMinutes: plannedMinutesSchema.optional(),
    completedMinutes: completedMinutesSchema.optional(),
    status: focusStatusSchema.optional(),
    notes: notesSchema.optional(),
    startedAt: dateTimeSchema.optional(),
    completedAt: nullableDateTimeSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar",
  });

export type FocusMode = z.infer<typeof focusModeSchema>;
export type FocusSessionStatus = z.infer<typeof focusStatusSchema>;
export type CreateFocusSessionInput = z.infer<typeof createFocusSessionSchema>;
export type UpdateFocusSessionInput = z.infer<typeof updateFocusSessionSchema>;
