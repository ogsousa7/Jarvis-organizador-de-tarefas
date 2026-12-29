import { listCards } from "@/features/cards/service";
import { listCategories } from "@/features/categories/service";
import { calculateFocusStats, type FocusStats } from "@/features/focus/stats";
import { listGoals } from "@/features/goals/service";
import { db } from "@/lib/db";
import {
  serializeCard,
  serializeCategory,
  serializeFocusSession,
  serializeGoal,
} from "@/lib/serializers";
import type {
  CardDTO,
  CategoryDTO,
  FocusSessionDTO,
  GoalDTO,
} from "@/types/domain";

export interface JarvisJsonExport {
  exportedAt: string;
  app: "JARVIS — Organizador de Tarefas";
  version: "1.0";
  summary: {
    categoriesCount: number;
    goalsCount: number;
    cardsCount: number;
    tasksCount: number;
    completedTasksCount: number;
    focusSessionsCount: number;
    focusStats: FocusStats;
  };
  categories: CategoryDTO[];
  goals: GoalDTO[];
  cards: CardDTO[];
  focusSessions: FocusSessionDTO[];
}

const CSV_BOM = "\uFEFF";
const CSV_HEADERS = [
  "id",
  "titulo",
  "descricao",
  "status",
  "prioridade",
  "categoria",
  "objetivo",
  "tags",
  "tarefas_concluidas",
  "tarefas_total",
  "criado_em",
  "atualizado_em",
] as const;

const FORMULA_INJECTION_PREFIX_REGEX = /^[\t\r\n]|^\s*[=+\-@]/;

export function escapeCsvCell(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined) {
    return "";
  }

  let text = String(value);

  // Protect spreadsheet tools (Excel/LibreOffice) from CSV Formula Injection
  if (FORMULA_INJECTION_PREFIX_REGEX.test(text)) {
    text = `'${text}`;
  }

  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

export async function buildJsonExport(): Promise<JarvisJsonExport> {
  const [categoriesRaw, goalsRaw, cardsRaw, focusSessionsRaw] =
    await Promise.all([
      listCategories(),
      listGoals(),
      listCards({}),
      db.focusSession.findMany({
        include: {
          card: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
        },
        orderBy: [{ startedAt: "desc" }, { createdAt: "desc" }],
      }),
    ]);

  const categories = categoriesRaw.map(serializeCategory);
  const goals = goalsRaw.map(serializeGoal);
  const cards = cardsRaw.map(serializeCard);
  const focusSessions = focusSessionsRaw.map(serializeFocusSession);

  const tasksCount = cards.reduce((acc, card) => acc + card.tasks.length, 0);
  const completedTasksCount = cards.reduce(
    (acc, card) => acc + card.tasks.filter((task) => task.done).length,
    0,
  );
  const focusStats = calculateFocusStats(focusSessionsRaw);

  return {
    exportedAt: new Date().toISOString(),
    app: "JARVIS — Organizador de Tarefas",
    version: "1.0",
    summary: {
      categoriesCount: categories.length,
      goalsCount: goals.length,
      cardsCount: cards.length,
      tasksCount,
      completedTasksCount,
      focusSessionsCount: focusSessions.length,
      focusStats,
    },
    categories,
    goals,
    cards,
    focusSessions,
  };
}

export async function buildCardsCsvExport(): Promise<string> {
  const cards = await listCards({});
  const rows: string[] = [CSV_HEADERS.join(",")];

  for (const card of cards) {
    const completedTasks = card.tasks.filter((task) => task.done).length;
    const totalTasks = card.tasks.length;
    const tagsText = card.tags.map((tag) => tag.name).join("; ");

    const columns = [
      card.id,
      card.title,
      card.description,
      card.status,
      card.priority,
      card.category?.name ?? "",
      card.goal?.title ?? "",
      tagsText,
      completedTasks,
      totalTasks,
      card.createdAt.toISOString(),
      card.updatedAt.toISOString(),
    ];

    rows.push(columns.map((cell) => escapeCsvCell(cell)).join(","));
  }

  return `${CSV_BOM}${rows.join("\r\n")}`;
}
