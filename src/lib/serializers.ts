import type { CardPriority, CardStatus } from "@/features/cards/schemas";
import type { CardWithRelations } from "@/features/cards/service";
import type { CategoryWithCount } from "@/features/categories/service";
import type { GoalStatus } from "@/features/goals/schemas";
import type { GoalWithProgress } from "@/features/goals/service";
import type { CardDTO, CategoryDTO, GoalDTO } from "@/types/domain";

function toCardStatus(status: string): CardStatus {
  if (
    status === "IDEA" ||
    status === "VALIDATING" ||
    status === "IN_PROGRESS" ||
    status === "DONE"
  ) {
    return status;
  }
  return "IDEA";
}

function toCardPriority(priority: string): CardPriority {
  if (priority === "LOW" || priority === "MEDIUM" || priority === "HIGH") {
    return priority;
  }
  return "MEDIUM";
}

function toGoalStatus(status: string): GoalStatus {
  if (status === "ACTIVE" || status === "COMPLETED" || status === "PAUSED") {
    return status;
  }
  return "ACTIVE";
}

export function serializeCategory(category: CategoryWithCount): CategoryDTO {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    color: category.color,
    createdAt: category.createdAt.toISOString(),
    _count: {
      cards: category._count.cards,
    },
  };
}

export function serializeCard(card: CardWithRelations): CardDTO {
  return {
    id: card.id,
    title: card.title,
    description: card.description,
    status: toCardStatus(card.status),
    priority: toCardPriority(card.priority),
    position: card.position,
    categoryId: card.categoryId,
    category: card.category
      ? {
          id: card.category.id,
          name: card.category.name,
          slug: card.category.slug,
          color: card.category.color,
          createdAt: card.category.createdAt.toISOString(),
        }
      : null,
    goalId: card.goalId,
    goal: card.goal
      ? {
          id: card.goal.id,
          title: card.goal.title,
          description: card.goal.description,
          targetDate: card.goal.targetDate
            ? card.goal.targetDate.toISOString()
            : null,
          status: toGoalStatus(card.goal.status),
          createdAt: card.goal.createdAt.toISOString(),
          updatedAt: card.goal.updatedAt.toISOString(),
        }
      : null,
    tags: card.tags.map((tag) => ({
      id: tag.id,
      name: tag.name,
    })),
    tasks: card.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      done: task.done,
      position: task.position,
      cardId: task.cardId,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    })),
    createdAt: card.createdAt.toISOString(),
    updatedAt: card.updatedAt.toISOString(),
  };
}

export function serializeGoal(goal: GoalWithProgress): GoalDTO {
  return {
    id: goal.id,
    title: goal.title,
    description: goal.description,
    targetDate: goal.targetDate ? goal.targetDate.toISOString() : null,
    status: toGoalStatus(goal.status),
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
    progress: goal.progress,
    cards: goal.cards.map((card) => ({
      id: card.id,
      title: card.title,
      status: toCardStatus(card.status),
      priority: toCardPriority(card.priority),
      category: card.category
        ? {
            id: card.category.id,
            name: card.category.name,
            slug: card.category.slug,
            color: card.category.color,
            createdAt: card.category.createdAt.toISOString(),
          }
        : null,
      tasks: card.tasks.map((task) => ({
        id: task.id,
        title: task.title,
        done: task.done,
        position: task.position,
        cardId: task.cardId,
        createdAt: task.createdAt.toISOString(),
        updatedAt: task.updatedAt.toISOString(),
      })),
    })),
  };
}
