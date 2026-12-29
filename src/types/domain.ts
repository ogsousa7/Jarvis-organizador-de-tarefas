import type { CardPriority, CardStatus } from "@/features/cards/schemas";
import type { GoalStatus } from "@/features/goals/schemas";
import type { GoalProgress } from "@/features/goals/service";

export type { CardPriority, CardStatus, GoalProgress, GoalStatus };

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  color: string;
  createdAt: string;
  _count?: {
    cards: number;
  };
}

export interface TagDTO {
  id: string;
  name: string;
}

export interface TaskDTO {
  id: string;
  title: string;
  done: boolean;
  position: number;
  cardId: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoalSummaryDTO {
  id: string;
  title: string;
  description: string | null;
  targetDate: string | null;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CardDTO {
  id: string;
  title: string;
  description: string;
  status: CardStatus;
  priority: CardPriority;
  position: number;
  categoryId: string | null;
  category: Omit<CategoryDTO, "_count"> | null;
  goalId: string | null;
  goal: GoalSummaryDTO | null;
  tags: TagDTO[];
  tasks: TaskDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface GoalCardItemDTO {
  id: string;
  title: string;
  status: CardStatus;
  priority: CardPriority;
  category: Omit<CategoryDTO, "_count"> | null;
  tasks: TaskDTO[];
}

export interface GoalDTO extends GoalSummaryDTO {
  cards: GoalCardItemDTO[];
  progress: GoalProgress;
}
