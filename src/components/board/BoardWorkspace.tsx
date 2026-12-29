"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { RotateCcw } from "lucide-react";
import {
  BoardFilters,
  type BoardFilterState,
} from "@/components/board/BoardFilters";
import { BrainDumpModal } from "@/components/board/BrainDumpModal";
import { CardDetailModal } from "@/components/board/CardDetailModal";
import { KanbanCardSurface } from "@/components/board/KanbanCard";
import { KanbanColumn } from "@/components/board/KanbanColumn";
import {
  QuickCaptureBar,
  type OrganizeWithAiPayload,
  type QuickCapturePayload,
} from "@/components/board/QuickCaptureBar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { KANBAN_COLUMNS } from "@/lib/constants";
import type {
  AiInsightSource,
  CardAiInsightDTO,
  CardDTO,
  CardStatus,
  CategoryDTO,
  GoalDTO,
  TaskDTO,
} from "@/types/domain";

interface OrganizeIdeaApiResponse {
  card: CardDTO;
  source: AiInsightSource;
}

export interface BoardWorkspaceProps {
  initialCards: CardDTO[];
  initialGoals: GoalDTO[];
  initialCategories: CategoryDTO[];
  initialGoalId?: string;
  initialCardId?: string;
}

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function sortByPosition(cards: CardDTO[]): CardDTO[] {
  return [...cards].sort((a, b) => {
    if (a.position !== b.position) {
      return a.position - b.position;
    }
    return a.createdAt.localeCompare(b.createdAt);
  });
}

function reindexColumnPositions(cards: CardDTO[]): CardDTO[] {
  const byStatus = new Map<CardStatus, CardDTO[]>();
  for (const col of KANBAN_COLUMNS) {
    byStatus.set(col.status, []);
  }
  for (const card of cards) {
    byStatus.get(card.status)?.push(card);
  }

  const next: CardDTO[] = [];
  for (const col of KANBAN_COLUMNS) {
    const colCards = sortByPosition(byStatus.get(col.status) ?? []);
    colCards.forEach((card, index) => {
      next.push({ ...card, position: index });
    });
  }
  return next;
}

function prependCardsToIdea(
  prevCards: CardDTO[],
  newCards: CardDTO[],
): CardDTO[] {
  if (newCards.length === 0) {
    return prevCards;
  }

  const offset = newCards.length;
  const shiftedPrev = prevCards.map((card) =>
    card.status === "IDEA"
      ? { ...card, position: card.position + offset }
      : card,
  );
  const positionedNew = newCards.map((card, index) => ({
    ...card,
    status: "IDEA" as const,
    position: index,
  }));

  return reindexColumnPositions([...positionedNew, ...shiftedPrev]);
}

function parseColumnDropId(id: string): CardStatus | null {
  if (!id.startsWith("column:")) {
    return null;
  }
  const status = id.replace("column:", "");
  if (
    status === "IDEA" ||
    status === "VALIDATING" ||
    status === "IN_PROGRESS" ||
    status === "DONE"
  ) {
    return status;
  }
  return null;
}

export function BoardWorkspace({
  initialCards,
  initialGoals,
  initialCategories,
  initialGoalId = "",
  initialCardId = "",
}: BoardWorkspaceProps) {
  const { toast } = useToast();

  const [cards, setCards] = useState<CardDTO[]>(initialCards);
  const [goals, setGoals] = useState<GoalDTO[]>(initialGoals);
  const [categories, setCategories] =
    useState<CategoryDTO[]>(initialCategories);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [filters, setFilters] = useState<BoardFilterState>({
    search: "",
    categoryId: "",
    tag: "",
    goalId: initialGoalId,
  });

  const [selectedCardId, setSelectedCardId] = useState<string | null>(() => {
    if (
      initialCardId &&
      initialCards.some((item) => item.id === initialCardId)
    ) {
      return initialCardId;
    }
    return null;
  });
  const [isBrainDumpOpen, setIsBrainDumpOpen] = useState(false);

  // Sync local state when Next.js <Activity> restores/updates server props
  const [prevInitialCards, setPrevInitialCards] = useState(initialCards);
  if (initialCards !== prevInitialCards) {
    setPrevInitialCards(initialCards);
    setCards(initialCards);
  }

  const [prevInitialGoals, setPrevInitialGoals] = useState(initialGoals);
  if (initialGoals !== prevInitialGoals) {
    setPrevInitialGoals(initialGoals);
    setGoals(initialGoals);
  }

  const [prevInitialCategories, setPrevInitialCategories] =
    useState(initialCategories);
  if (initialCategories !== prevInitialCategories) {
    setPrevInitialCategories(initialCategories);
    setCategories(initialCategories);
  }

  const [prevInitialGoalId, setPrevInitialGoalId] = useState(initialGoalId);
  if (initialGoalId !== prevInitialGoalId) {
    setPrevInitialGoalId(initialGoalId);
    setFilters((prev) => ({ ...prev, goalId: initialGoalId }));
  }

  const [prevInitialCardId, setPrevInitialCardId] = useState(initialCardId);
  if (initialCardId !== prevInitialCardId) {
    setPrevInitialCardId(initialCardId);
    if (
      initialCardId &&
      initialCards.some((item) => item.id === initialCardId)
    ) {
      setSelectedCardId(initialCardId);
    } else if (!initialCardId) {
      setSelectedCardId(null);
    }
  }

  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const dragSnapshotRef = useRef<CardDTO[] | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const selectedCard = useMemo(
    () => cards.find((item) => item.id === selectedCardId) ?? null,
    [cards, selectedCardId],
  );

  const activeDragCard = useMemo(
    () => cards.find((item) => item.id === activeDragId) ?? null,
    [cards, activeDragId],
  );

  const availableTags = useMemo(() => {
    const unique = new Set<string>();
    for (const card of cards) {
      for (const tag of card.tags) {
        unique.add(tag.name);
      }
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [cards]);

  const filteredCards = useMemo(() => {
    const needle = normalizeSearch(filters.search.trim());
    return cards.filter((card) => {
      if (filters.categoryId && card.categoryId !== filters.categoryId) {
        return false;
      }
      if (filters.goalId && card.goalId !== filters.goalId) {
        return false;
      }
      if (
        filters.tag &&
        !card.tags.some((tag) => tag.name === filters.tag)
      ) {
        return false;
      }
      if (needle.length > 0) {
        const matchesTitle = normalizeSearch(card.title).includes(needle);
        const matchesDesc = normalizeSearch(card.description).includes(needle);
        const matchesTag = card.tags.some((tag) =>
          normalizeSearch(tag.name).includes(needle),
        );
        const matchesTask = card.tasks.some((task) =>
          normalizeSearch(task.title).includes(needle),
        );
        if (!matchesTitle && !matchesDesc && !matchesTag && !matchesTask) {
          return false;
        }
      }
      return true;
    });
  }, [cards, filters]);

  const cardsByColumn = useMemo(() => {
    const grouped: Record<CardStatus, CardDTO[]> = {
      IDEA: [],
      VALIDATING: [],
      IN_PROGRESS: [],
      DONE: [],
    };
    for (const card of filteredCards) {
      grouped[card.status].push(card);
    }
    return {
      IDEA: sortByPosition(grouped.IDEA),
      VALIDATING: sortByPosition(grouped.VALIDATING),
      IN_PROGRESS: sortByPosition(grouped.IN_PROGRESS),
      DONE: sortByPosition(grouped.DONE),
    };
  }, [filteredCards]);

  const hasActiveFilter =
    filters.search.trim().length > 0 ||
    filters.categoryId.length > 0 ||
    filters.tag.length > 0 ||
    filters.goalId.length > 0;

  const activeCardsCount = useMemo(
    () => cards.filter((card) => card.status !== "DONE").length,
    [cards],
  );

  const reloadBoard = useCallback(async () => {
    setSyncError(null);
    try {
      const [freshCards, freshGoals, freshCategories] = await Promise.all([
        apiRequest<CardDTO[]>("/api/cards"),
        apiRequest<GoalDTO[]>("/api/goals"),
        apiRequest<CategoryDTO[]>("/api/categories"),
      ]);
      setCards(freshCards);
      setGoals(freshGoals);
      setCategories(freshCategories);
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Falha ao sincronizar o quadro com o servidor.";
      setSyncError(message);
    }
  }, []);

  const handleQuickCapture = useCallback(
    async (payload: QuickCapturePayload): Promise<boolean> => {
      try {
        const created = await apiRequest<CardDTO>("/api/cards", {
          method: "POST",
          body: JSON.stringify({
            title: payload.title,
            categoryId: payload.categoryId,
            priority: payload.priority,
            status: "IDEA",
          }),
        });

        setCards((prev) => reindexColumnPositions([...prev, created]));
        toast({
          variant: "success",
          title: "Ideia capturada no quadro",
          description: `"${created.title}" foi adicionada em Ideia.`,
        });
        return true;
      } catch (error) {
        toast({
          variant: "error",
          title: "Não foi possível salvar a ideia",
          description:
            error instanceof ApiClientError
              ? error.message
              : "Verifique a conexão e tente novamente.",
        });
        return false;
      }
    },
    [toast],
  );

  const handleOrganizeWithAi = useCallback(
    async (payload: OrganizeWithAiPayload): Promise<boolean> => {
      try {
        const result = await apiRequest<OrganizeIdeaApiResponse>(
          "/api/ai/organize",
          {
            method: "POST",
            body: JSON.stringify(payload),
          },
        );

        setCards((prev) => prependCardsToIdea(prev, [result.card]));

        const categoryLabel = result.card.category?.name ?? "Sem categoria";
        const tasksCount = result.card.tasks.length;
        if (result.source === "GEMINI") {
          toast({
            variant: "success",
            title: "Ideia organizada via Gemini API",
            description: `"${result.card.title}" (${categoryLabel}, ${tasksCount} passos) adicionada no topo de Ideia.`,
          });
        } else {
          toast({
            variant: "info",
            title: "Ideia organizada no Modo Tático Local",
            description: `"${result.card.title}" (${categoryLabel}, ${tasksCount} passos) criada. Dica: adicione GEMINI_API_KEY no .env.local para usar a Gemini API.`,
          });
        }
        return true;
      } catch (error) {
        toast({
          variant: "error",
          title: "Não foi possível organizar a ideia com IA",
          description:
            error instanceof ApiClientError
              ? error.message
              : "Verifique a conexão e tente novamente.",
        });
        return false;
      }
    },
    [toast],
  );

  const handleBrainDumpCardsCreated = useCallback(
    (createdCards: CardDTO[], source: AiInsightSource) => {
      setCards((prev) => prependCardsToIdea(prev, createdCards));
      const count = createdCards.length;
      if (source === "GEMINI") {
        toast({
          variant: "success",
          title: `${count} ${count === 1 ? "ideia organizada" : "ideias organizadas"} via Gemini API`,
          description:
            "Todos os cartões foram adicionados no topo da coluna Ideia com tags e próximos passos.",
        });
      } else {
        toast({
          variant: "info",
          title: `${count} ${count === 1 ? "ideia organizada" : "ideias organizadas"} no Modo Tático Local`,
          description:
            "Cartões criados no topo de Ideia. Dica: adicione GEMINI_API_KEY no .env.local para ativar a Gemini API.",
        });
      }
    },
    [toast],
  );

  const handleCardUpdated = useCallback((updated: CardDTO) => {
    setCards((prev) =>
      reindexColumnPositions(
        prev.map((item) => (item.id === updated.id ? updated : item)),
      ),
    );
  }, []);

  const handleCardInsightUpdated = useCallback(
    (cardId: string, insight: CardAiInsightDTO) => {
      setCards((prev) =>
        prev.map((item) =>
          item.id === cardId
            ? {
                ...item,
                aiInsight: insight,
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
    },
    [],
  );

  const handleCardTasksChanged = useCallback(
    (cardId: string, updater: (prevTasks: TaskDTO[]) => TaskDTO[]) => {
      setCards((prev) =>
        prev.map((item) =>
          item.id === cardId
            ? {
                ...item,
                tasks: updater(item.tasks),
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
    },
    [],
  );

  const handleCardDeleted = useCallback((cardId: string) => {
    setCards((prev) =>
      reindexColumnPositions(prev.filter((item) => item.id !== cardId)),
    );
  }, []);

  const handleDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    setActiveDragId(id);
    dragSnapshotRef.current = cards;
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) {
      return;
    }

    setCards((prev) => {
      const activeCard = prev.find((item) => item.id === activeId);
      if (!activeCard) {
        return prev;
      }

      const overColumnStatus = parseColumnDropId(overId);
      const overCard = overColumnStatus
        ? null
        : prev.find((item) => item.id === overId);

      const targetStatus: CardStatus | null =
        overColumnStatus ?? overCard?.status ?? null;

      if (!targetStatus || activeCard.status === targetStatus) {
        return prev;
      }

      const withoutActive = prev.filter((item) => item.id !== activeId);
      const targetColumnCards = sortByPosition(
        withoutActive.filter((item) => item.status === targetStatus),
      );

      let insertIndex = targetColumnCards.length;
      if (overCard) {
        const overIdx = targetColumnCards.findIndex(
          (item) => item.id === overCard.id,
        );
        if (overIdx >= 0) {
          insertIndex = overIdx;
        }
      }

      const movedCard: CardDTO = {
        ...activeCard,
        status: targetStatus,
      };
      targetColumnCards.splice(insertIndex, 0, movedCard);

      const positionedTargetCards = targetColumnCards.map((card, index) => ({
        ...card,
        position: index,
      }));
      const otherColumns = withoutActive.filter(
        (item) => item.status !== targetStatus,
      );
      return reindexColumnPositions([...otherColumns, ...positionedTargetCards]);
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    const snapshot = dragSnapshotRef.current;
    setActiveDragId(null);
    dragSnapshotRef.current = null;

    if (!over || !snapshot) {
      if (snapshot) {
        setCards(snapshot);
      }
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    let finalCards = cards;

    const activeCard = cards.find((item) => item.id === activeId);
    if (!activeCard) {
      return;
    }

    const overColumnStatus = parseColumnDropId(overId);
    const overCard = overColumnStatus
      ? null
      : cards.find((item) => item.id === overId);

    if (
      overCard &&
      overCard.status === activeCard.status &&
      activeId !== overId
    ) {
      const colCards = sortByPosition(
        cards.filter((item) => item.status === activeCard.status),
      );
      const oldIndex = colCards.findIndex((item) => item.id === activeId);
      const newIndex = colCards.findIndex((item) => item.id === overId);

      if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
        const reordered = arrayMove(colCards, oldIndex, newIndex).map(
          (card, index) => ({ ...card, position: index }),
        );
        const others = cards.filter(
          (item) => item.status !== activeCard.status,
        );
        finalCards = reindexColumnPositions([...others, ...reordered]);
        setCards(finalCards);
      }
    }

    const originalCard = snapshot.find((item) => item.id === activeId);
    const updatedCard = finalCards.find((item) => item.id === activeId);
    if (!originalCard || !updatedCard) {
      return;
    }

    const targetColumnSorted = sortByPosition(
      finalCards.filter((item) => item.status === updatedCard.status),
    );
    const targetPosition = targetColumnSorted.findIndex(
      (item) => item.id === activeId,
    );

    const changed =
      originalCard.status !== updatedCard.status ||
      originalCard.position !== targetPosition;

    if (!changed) {
      return;
    }

    try {
      const persisted = await apiRequest<CardDTO>(`/api/cards/${activeId}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: updatedCard.status,
          position: Math.max(0, targetPosition),
        }),
      });
      setCards((prev) =>
        reindexColumnPositions(
          prev.map((item) => (item.id === persisted.id ? persisted : item)),
        ),
      );
    } catch (error) {
      setCards(snapshot);
      toast({
        variant: "error",
        title: "Não foi possível mover o cartão",
        description:
          error instanceof ApiClientError
            ? error.message
            : "A posição original foi restaurada.",
      });
    }
  };

  const handleDragCancel = () => {
    if (dragSnapshotRef.current) {
      setCards(dragSnapshotRef.current);
    }
    setActiveDragId(null);
    dragSnapshotRef.current = null;
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      categoryId: "",
      tag: "",
      goalId: "",
    });
  };

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6 min-h-full">
      {/* Page Header */}
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-headline text-[26px] sm:text-[28px] font-bold leading-9 tracking-tight text-on-surface">
              Quadro
            </h1>
            <span className="font-mono text-xs text-primary bg-primary/10 border border-primary/30 px-2.5 py-1 rounded-sm tabular-nums">
              {activeCardsCount}{" "}
              {activeCardsCount === 1 ? "cartão ativo" : "cartões ativos"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="w-1.5 h-1.5 rounded-full bg-primary-container"
              aria-hidden="true"
            />
            <span className="font-mono text-xs text-on-surface-variant">
              Núcleo JARVIS sincronizado
            </span>
          </div>
        </div>

        {/* Hero: Captura Rápida */}
        <QuickCaptureBar
          categories={categories}
          onCreateCard={handleQuickCapture}
          onOrganizeWithAi={handleOrganizeWithAi}
          onOpenBrainDump={() => setIsBrainDumpOpen(true)}
        />

        {/* Filters Row */}
        <BoardFilters
          filters={filters}
          categories={categories}
          goals={goals}
          availableTags={availableTags}
          onChange={setFilters}
          onClear={clearFilters}
        />
      </header>

      {/* Sync Error Banner */}
      {syncError ? (
        <ErrorState message={syncError} onRetry={() => void reloadBoard()} />
      ) : null}

      {/* Empty States or Kanban Columns */}
      {cards.length === 0 ? (
        <EmptyState
          title="Capture sua primeira ideia"
          description="Use a barra de captura rápida acima — por voz ou texto — para transformar pensamentos soltos em cartões acionáveis."
          imageAlt="Núcleo JARVIS aguardando a primeira ideia no quadro"
        />
      ) : filteredCards.length === 0 && hasActiveFilter ? (
        <EmptyState
          title="Nenhum cartão encontrado com esses filtros"
          description="Tente ajustar a busca ou limpar os filtros ativos para visualizar novamente todos os seus cartões."
          imageAlt="Núcleo JARVIS sem resultados para os filtros atuais"
          action={
            <Button variant="primary" size="md" onClick={clearFilters}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <DndContext
          id="jarvis-kanban-dnd"
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={(event) => void handleDragEnd(event)}
          onDragCancel={handleDragCancel}
        >
          <section
            aria-label="Colunas do quadro Kanban"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start flex-1"
          >
            {KANBAN_COLUMNS.map((column) => (
              <KanbanColumn
                key={column.status}
                column={column}
                cards={cardsByColumn[column.status]}
                onSelectCard={(card) => setSelectedCardId(card.id)}
              />
            ))}
          </section>

          <DragOverlay dropAnimation={{ duration: 180, easing: "ease-out" }}>
            {activeDragCard ? (
              <KanbanCardSurface card={activeDragCard} isOverlay />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Brain Dump Modal */}
      <BrainDumpModal
        open={isBrainDumpOpen}
        onClose={() => setIsBrainDumpOpen(false)}
        onCardsCreated={handleBrainDumpCardsCreated}
        onSelectCard={(cardId) => setSelectedCardId(cardId)}
      />

      {/* Card Detail Modal */}
      <CardDetailModal
        card={selectedCard}
        categories={categories}
        goals={goals}
        onClose={() => setSelectedCardId(null)}
        onCardUpdated={handleCardUpdated}
        onCardTasksChanged={handleCardTasksChanged}
        onCardInsightUpdated={handleCardInsightUpdated}
        onCardDeleted={handleCardDeleted}
      />
    </div>
  );
}
