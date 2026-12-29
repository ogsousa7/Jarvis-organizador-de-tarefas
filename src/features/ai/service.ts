import { Prisma } from "@prisma/client";
import { normalizeTagNames } from "@/features/cards/schemas";
import type { CardWithRelations } from "@/features/cards/service";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { serializeCard, serializeCardAiInsight } from "@/lib/serializers";
import type { CardAiInsightDTO, CardDTO } from "@/types/domain";
import {
  DEFAULT_GEMINI_MODEL,
  analyzeCardWithGemini,
  generateBrainDumpWithGemini,
  generateStructuredIdeaWithGemini,
  getGeminiConfiguration,
} from "./gemini-client";
import {
  analyzeCardHeuristic,
  normalizeText,
  organizeIdeaHeuristic,
  processBrainDumpHeuristic,
} from "./heuristic";
import {
  brainDumpInputSchema,
  organizeIdeaInputSchema,
  type AiSource,
  type AiStatusDTO,
  type BrainDumpInput,
  type OrganizeIdeaInput,
  type StructuredIdeaOutput,
} from "./schemas";

const cardInclude = {
  category: true,
  goal: true,
  tags: {
    orderBy: { name: "asc" },
  },
  tasks: {
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  },
  aiInsight: true,
} satisfies Prisma.CardInclude;

interface CategoryLookupItem {
  id: string;
  name: string;
  slug: string;
}

function resolveCategoryIdByName(
  categoryName: string,
  categories: ReadonlyArray<CategoryLookupItem>,
): string | null {
  if (categories.length === 0) {
    return null;
  }

  const normalizedTarget = normalizeText(categoryName);

  const exact = categories.find(
    (category) =>
      normalizeText(category.name) === normalizedTarget ||
      normalizeText(category.slug) === normalizedTarget,
  );
  if (exact) {
    return exact.id;
  }

  const partial = categories.find((category) => {
    const normalizedName = normalizeText(category.name);
    return (
      normalizedName.includes(normalizedTarget) ||
      normalizedTarget.includes(normalizedName)
    );
  });

  return partial ? partial.id : null;
}

async function persistStructuredCardsAtTopOfIdea(
  items: ReadonlyArray<{
    structured: StructuredIdeaOutput;
    categoryId: string | null;
    goalId: string | null;
    source: AiSource;
  }>,
): Promise<CardWithRelations[]> {
  return db.$transaction(async (tx) => {
    const existingIdeas = await tx.card.findMany({
      where: { status: "IDEA" },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      select: { id: true, position: true },
    });

    const offset = items.length;
    for (let index = 0; index < existingIdeas.length; index += 1) {
      const sibling = existingIdeas[index];
      const nextPosition = index + offset;
      if (sibling.position !== nextPosition) {
        await tx.card.update({
          where: { id: sibling.id },
          data: { position: nextPosition },
        });
      }
    }

    const createdCards: CardWithRelations[] = [];

    for (let index = 0; index < items.length; index += 1) {
      const { structured, categoryId, goalId, source } = items[index];
      const normalizedTags = normalizeTagNames(structured.tags);
      const tasksToCreate = structured.nextSteps.slice(0, 3);

      const created = await tx.card.create({
        data: {
          title: structured.title,
          description: structured.description,
          status: "IDEA",
          priority: structured.priority,
          position: index,
          categoryId,
          goalId,
          tags:
            normalizedTags.length > 0
              ? {
                  connectOrCreate: normalizedTags.map((name) => ({
                    where: { name },
                    create: { name },
                  })),
                }
              : undefined,
          tasks:
            tasksToCreate.length > 0
              ? {
                  create: tasksToCreate.map((stepTitle, stepIndex) => ({
                    title: stepTitle,
                    done: false,
                    position: stepIndex,
                  })),
                }
              : undefined,
          aiInsight: {
            create: {
              summary: structured.summary,
              effort: structured.effort,
              cost: structured.cost,
              potential: structured.potential,
              suggestedStepsJson: JSON.stringify(tasksToCreate),
              source,
            },
          },
        },
        include: cardInclude,
      });

      createdCards.push(created);
    }

    return createdCards;
  });
}

export function getAiStatus(): AiStatusDTO {
  const { apiKey, model } = getGeminiConfiguration();
  const configured = Boolean(apiKey);

  return {
    configured,
    provider: configured ? "GEMINI" : "HEURISTIC",
    model: configured ? model : `heuristic-tactical-v1 (${DEFAULT_GEMINI_MODEL} inativo)`,
  };
}

export async function organizeIdea(
  rawInput: OrganizeIdeaInput,
): Promise<{ card: CardDTO; source: AiSource }> {
  const input = organizeIdeaInputSchema.parse(rawInput);

  const categories = await db.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });

  if (input.categoryId) {
    const categoryExists = categories.some(
      (category) => category.id === input.categoryId,
    );
    if (!categoryExists) {
      throw new NotFoundError("Categoria não encontrada");
    }
  }

  if (input.goalId) {
    const goal = await db.goal.findUnique({
      where: { id: input.goalId },
      select: { id: true },
    });
    if (!goal) {
      throw new NotFoundError("Objetivo não encontrado");
    }
  }

  const availableCategoryNames = categories.map((category) => category.name);
  const preferredCategory = input.categoryId
    ? categories.find((category) => category.id === input.categoryId) ?? null
    : null;

  const geminiResult = await generateStructuredIdeaWithGemini({
    rawText: input.rawText,
    availableCategories: availableCategoryNames,
  });

  let structured: StructuredIdeaOutput;
  let source: AiSource;

  if (geminiResult.ok) {
    structured = {
      ...geminiResult.data,
      priority: input.priority ?? geminiResult.data.priority,
    };
    source = "GEMINI";
  } else {
    if (getGeminiConfiguration().apiKey) {
      console.warn(
        "[JARVIS AI] Fallback para motor heurístico em organizeIdea:",
        geminiResult.reason,
      );
    }
    structured = organizeIdeaHeuristic(input.rawText, {
      availableCategoryNames,
      preferredCategoryName: preferredCategory?.name ?? null,
      preferredPriority: input.priority,
    });
    source = "HEURISTIC";
  }

  const resolvedCategoryId =
    input.categoryId ?? resolveCategoryIdByName(structured.categoryName, categories);

  const [createdCard] = await persistStructuredCardsAtTopOfIdea([
    {
      structured,
      categoryId: resolvedCategoryId,
      goalId: input.goalId ?? null,
      source,
    },
  ]);

  return {
    card: serializeCard(createdCard),
    source,
  };
}

export async function processBrainDump(
  rawInput: BrainDumpInput,
): Promise<{ cards: CardDTO[]; source: AiSource }> {
  const input = brainDumpInputSchema.parse(rawInput);

  const categories = await db.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });

  const availableCategoryNames = categories.map((category) => category.name);

  const geminiResult = await generateBrainDumpWithGemini({
    rawText: input.rawText,
    availableCategories: availableCategoryNames,
  });

  let ideas: StructuredIdeaOutput[];
  let source: AiSource;

  if (geminiResult.ok) {
    ideas = geminiResult.data.ideas;
    source = "GEMINI";
  } else {
    if (getGeminiConfiguration().apiKey) {
      console.warn(
        "[JARVIS AI] Fallback para motor heurístico em processBrainDump:",
        geminiResult.reason,
      );
    }
    ideas = processBrainDumpHeuristic(input.rawText, {
      availableCategoryNames,
    }).ideas;
    source = "HEURISTIC";
  }

  const persistedCards = await persistStructuredCardsAtTopOfIdea(
    ideas.map((structured) => ({
      structured,
      categoryId: resolveCategoryIdByName(structured.categoryName, categories),
      goalId: null,
      source,
    })),
  );

  return {
    cards: persistedCards.map(serializeCard),
    source,
  };
}

export async function analyzeCardWithAi(
  cardId: string,
): Promise<{ insight: CardAiInsightDTO; source: AiSource }> {
  const card = await db.card.findUnique({
    where: { id: cardId },
    include: cardInclude,
  });

  if (!card) {
    throw new NotFoundError("Cartão não encontrado");
  }

  const context = {
    title: card.title,
    description: card.description,
    categoryName: card.category?.name ?? null,
    tags: card.tags.map((tag) => tag.name),
    existingTaskTitles: card.tasks.map((task) => task.title),
  };

  const geminiResult = await analyzeCardWithGemini(context);

  let analysis;
  let source: AiSource;

  if (geminiResult.ok) {
    analysis = geminiResult.data;
    source = "GEMINI";
  } else {
    if (getGeminiConfiguration().apiKey) {
      console.warn(
        "[JARVIS AI] Fallback para motor heurístico em analyzeCardWithAi:",
        geminiResult.reason,
      );
    }
    analysis = analyzeCardHeuristic(context);
    source = "HEURISTIC";
  }

  const savedInsight = await db.cardAiInsight.upsert({
    where: { cardId: card.id },
    create: {
      cardId: card.id,
      summary: analysis.summary,
      effort: analysis.effort,
      cost: analysis.cost,
      potential: analysis.potential,
      suggestedStepsJson: JSON.stringify(analysis.suggestedSteps),
      source,
    },
    update: {
      summary: analysis.summary,
      effort: analysis.effort,
      cost: analysis.cost,
      potential: analysis.potential,
      suggestedStepsJson: JSON.stringify(analysis.suggestedSteps),
      source,
    },
  });

  return {
    insight: serializeCardAiInsight(savedInsight),
    source,
  };
}
