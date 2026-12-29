const BRAZIL_TIME_ZONE = "America/Sao_Paulo";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface FocusStatSessionInput {
  mode: string;
  status: string;
  completedMinutes: number;
  startedAt: Date | string;
}

export interface FocusStats {
  completedFocusSessions: number;
  totalFocusMinutes: number;
  focusSessionsThisWeek: number;
  focusMinutesThisWeek: number;
  currentStreakDays: number;
}

const brazilDatePartsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: BRAZIL_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function toBrazilDayKey(date: Date): string {
  const parts = brazilDatePartsFormatter.formatToParts(date);
  let year = "0000";
  let month = "01";
  let day = "01";

  for (const part of parts) {
    if (part.type === "year") {
      year = part.value;
    } else if (part.type === "month") {
      month = part.value;
    } else if (part.type === "day") {
      day = part.value;
    }
  }

  return `${year}-${month}-${day}`;
}

function shiftDayKey(dayKey: string, deltaDays: number): string {
  const [yearStr, monthStr, dayStr] = dayKey.split("-");
  const shifted = new Date(
    Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr) + deltaDays),
  );
  const year = String(shifted.getUTCFullYear()).padStart(4, "0");
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseSessionDate(value: Date | string): Date | null {
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function calculateFocusStats(
  sessions: ReadonlyArray<FocusStatSessionInput>,
  now: Date = new Date(),
): FocusStats {
  const cutoffMs = now.getTime() - SEVEN_DAYS_MS;
  const nowMs = now.getTime();
  const focusDayKeys = new Set<string>();

  let completedFocusSessions = 0;
  let totalFocusMinutes = 0;
  let focusSessionsThisWeek = 0;
  let focusMinutesThisWeek = 0;

  for (const session of sessions) {
    if (session.mode !== "FOCUS" || session.status !== "COMPLETED") {
      continue;
    }

    const minutes = Math.max(0, session.completedMinutes);
    completedFocusSessions += 1;
    totalFocusMinutes += minutes;

    const startedAt = parseSessionDate(session.startedAt);
    if (!startedAt) {
      continue;
    }

    const startedMs = startedAt.getTime();
    if (startedMs >= cutoffMs && startedMs <= nowMs) {
      focusSessionsThisWeek += 1;
      focusMinutesThisWeek += minutes;
    }

    focusDayKeys.add(toBrazilDayKey(startedAt));
  }

  const todayKey = toBrazilDayKey(now);
  const yesterdayKey = shiftDayKey(todayKey, -1);

  let currentStreakDays = 0;
  let cursor: string | null = null;

  if (focusDayKeys.has(todayKey)) {
    cursor = todayKey;
  } else if (focusDayKeys.has(yesterdayKey)) {
    cursor = yesterdayKey;
  }

  while (cursor && focusDayKeys.has(cursor)) {
    currentStreakDays += 1;
    cursor = shiftDayKey(cursor, -1);
  }

  return {
    completedFocusSessions,
    totalFocusMinutes,
    focusSessionsThisWeek,
    focusMinutesThisWeek,
    currentStreakDays,
  };
}
