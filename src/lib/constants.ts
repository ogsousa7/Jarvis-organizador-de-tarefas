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
      "text-on-surface-variant bg-surface-container-low border-outline-variant",
  },
  {
    status: "VALIDATING",
    label: "Validando",
    dotClassName: "bg-warning",
    counterClassName:
      "text-warning bg-warning/10 border-warning/30",
  },
  {
    status: "IN_PROGRESS",
    label: "Em execução",
    dotClassName: "bg-primary-container",
    counterClassName:
      "text-primary bg-primary/10 border-primary/30",
  },
  {
    status: "DONE",
    label: "Concluído",
    dotClassName: "bg-success",
    counterClassName:
      "text-success bg-success/10 border-success/30",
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
    badgeClassName: "text-danger bg-danger/10 border border-danger/25",
  },
  MEDIUM: {
    label: "Média",
    badgeClassName: "text-warning bg-warning/10 border border-warning/25",
  },
  LOW: {
    label: "Baixa",
    badgeClassName: "text-success bg-success/10 border border-success/25",
  },
};

export const GOAL_STATUS_META: Record<
  GoalStatus,
  { label: string; badgeClassName: string }
> = {
  ACTIVE: {
    label: "Ativo",
    badgeClassName: "text-primary bg-primary/15 border border-primary/30",
  },
  COMPLETED: {
    label: "Concluído",
    badgeClassName: "text-success bg-success/15 border border-success/30",
  },
  PAUSED: {
    label: "Pausado",
    badgeClassName: "text-warning bg-warning/15 border border-warning/30",
  },
};

export const CATEGORY_COLOR_PRESETS: ReadonlyArray<{
  label: string;
  hex: string;
}> = [
  { label: "Ciano Arco", hex: "#38BDF8" },
  { label: "Ciano Claro", hex: "#8ED5FF" },
  { label: "Esmeralda", hex: "#4EDEA3" },
  { label: "Âmbar Telemetria", hex: "#FFB95F" },
  { label: "Âmbar Intenso", hex: "#EE9800" },
  { label: "Coral Alerta", hex: "#FFB3AD" },
  { label: "Ouro Técnico", hex: "#FFC176" },
  { label: "Titânio", hex: "#87929A" },
];
