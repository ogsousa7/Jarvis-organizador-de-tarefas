"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { KanbanCard } from "@/components/board/KanbanCard";
import type { KanbanColumnMeta } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CardDTO } from "@/types/domain";

export interface KanbanColumnProps {
  column: KanbanColumnMeta;
  cards: CardDTO[];
  onSelectCard: (card: CardDTO) => void;
}

export function KanbanColumn({
  column,
  cards,
  onSelectCard,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${column.status}`,
    data: {
      type: "column",
      status: column.status,
    },
  });

  return (
    <div
      ref={setNodeRef}
      aria-label={`Coluna ${column.label}`}
      className={cn(
        "rounded-md bg-surface-container-lowest border p-3 flex flex-col gap-3 min-h-[260px] transition-colors duration-100",
        isOver
          ? "border-primary/70 bg-surface-container-low/50"
          : "border-outline-variant",
      )}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span
            className={cn("w-2 h-2 rounded-full shrink-0", column.dotClassName)}
            aria-hidden="true"
          />
          <h2 className="font-title text-[15px] font-semibold text-on-surface">
            {column.label}
          </h2>
        </div>

        <span
          className={cn(
            "font-mono text-xs border px-2 py-0.5 rounded-sm tabular-nums",
            column.counterClassName,
          )}
        >
          {cards.length}
        </span>
      </div>

      {/* Sortable Card List */}
      <SortableContext
        items={cards.map((card) => card.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col gap-2.5 flex-1">
          {cards.length === 0 ? (
            <div className="flex-1 min-h-[120px] rounded-sm border border-dashed border-outline-variant/60 flex items-center justify-center p-4 text-center">
              <p className="font-mono text-xs text-outline">
                Arraste um cartão para cá
              </p>
            </div>
          ) : (
            cards.map((card) => (
              <KanbanCard key={card.id} card={card} onSelect={onSelectCard} />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}
