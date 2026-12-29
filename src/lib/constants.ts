import type { CardPriority, CardStatus } from "@/features/cards/schemas";
import type { GoalStatus } from "@/features/goals/schemas";

export interface KanbanColumnMeta {
  status: CardStatus;
  label: string;
  dotClassName: string;
  counterClassName: string;
}

export const KANBAN_COLUMNS: ReadonlyArray<KanbanColumnMeta> = [
  {
    status: "IDEA",
    label: "Ideia",
    dotClassName: "bg-outline",
    counterClassName:
      "text-on-surface-variant bg-white/[0.06] border-outline-variant",
  },
  {
    status: "VALIDATING",
    label: "Validando",
    dotClassName: "bg-warning",
    counterClassName: "text-warning bg-warning/12 border-warning/25",
  },
  {
    status: "IN_PROGRESS",
    label: "Em execução",
    dotClassName: "bg-accent",
    counterClassName: "text-primary bg-accent/15 border-accent/30",
  },
  {
    status: "DONE",
    label: "Concluído",
    dotClassName: "bg-success",
    counterClassName: "text-success bg-success/12 border-success/25",
  },
];

export const CARD_STATUS_LABELS: Record<CardStatus, string> = {
  IDEA: "Ideia",
  VALIDATING: "Validando",
  IN_PROGRESS: "Em execução",
  DONE: "Concluído",
};

export const CARD_PRIORITY_META: Record<
  CardPriority,
  { label: string; badgeClassName: string }
> = {
  HIGH: {
    label: "Alta",
    badgeClassName: "text-danger bg-danger/12 border border-danger/25",
  },
  MEDIUM: {
    label: "Média",
    badgeClassName: "text-warning bg-warning/12 border border-warning/25",
  },
  LOW: {
    label: "Baixa",
    badgeClassName: "text-success bg-success/12 border border-success/25",
  },
};

export const GOAL_STATUS_META: Record<
  GoalStatus,
  { label: string; badgeClassName: string }
> = {
  ACTIVE: {
    label: "Ativo",
    badgeClassName: "text-primary bg-accent/15 border border-accent/25",
  },
  COMPLETED: {
    label: "Concluído",
    badgeClassName: "text-success bg-success/15 border border-success/25",
  },
  PAUSED: {
    label: "Pausado",
    badgeClassName: "text-warning bg-warning/15 border border-warning/25",
  },
};

export const CATEGORY_COLOR_PRESETS: ReadonlyArray<{
  label: string;
  hex: string;
}> = [
  { label: "Azul Sistema", hex: "#0A84FF" },
  { label: "Ciano JARVIS", hex: "#64D2FF" },
  { label: "Verde Sistema", hex: "#30D158" },
  { label: "Âmbar", hex: "#FF9F0A" },
  { label: "Coral", hex: "#FF453A" },
  { label: "Índigo", hex: "#6D7CFF" },
  { label: "Menta", hex: "#00DAC3" },
  { label: "Grafite", hex: "#8E8E93" },
];
