"use client";

import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Flag, GripVertical } from "lucide-react";
import { CARD_PRIORITY_META } from "@/lib/constants";
import { cn, hexToRgba } from "@/lib/utils";
import type { CardDTO } from "@/types/domain";

export interface KanbanCardSurfaceProps {
  card: CardDTO;
  isOverlay?: boolean;
  isDragging?: boolean;
  dragHandle?: ReactNode;
  onClick?: () => void;
}

export function KanbanCardSurface({
  card,
  isOverlay = false,
  isDragging = false,
  dragHandle,
  onClick,
}: KanbanCardSurfaceProps) {
  const totalTasks = card.tasks.length;
  const doneTasks = card.tasks.filter((task) => task.done).length;
  const progressPct =
    totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const isDone = card.status === "DONE";
  const priorityMeta = CARD_PRIORITY_META[card.priority];
  const visibleTags = card.tags.slice(0, 3);
  const extraTags = Math.max(0, card.tags.length - visibleTags.length);

  return (
    <article
      onClick={onClick}
      className={cn(
        "rounded-xl bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-2.5",
        "transition-all duration-150 ease-out select-none shadow-[0_1px_2px_rgba(0,0,0,0.22)]",
        !isOverlay &&
          "hover:border-white/[0.15] hover:bg-surface-container cursor-pointer",
        isOverlay &&
          "border-accent/70 bg-surface-container scale-[1.02] rotate-[1deg] cursor-grabbing shadow-[0_18px_40px_rgba(0,0,0,0.55)] ring-1 ring-accent/35",
        isDragging && "opacity-35 border-dashed border-accent/50",
      )}
    >
      {/* Top Meta Row: Category + Priority + Dedicated Drag Handle */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {card.category ? (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium truncate max-w-[165px]"
              style={{
                color: card.category.color,
                backgroundColor: hexToRgba(card.category.color, 0.14),
                border: `1px solid ${hexToRgba(card.category.color, 0.28)}`,
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: card.category.color }}
                aria-hidden="true"
              />
              <span className="truncate">{card.category.name}</span>
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-on-surface-variant bg-white/[0.06] border border-outline-variant">
              Geral
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isDone ? (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium text-success bg-success/12 border border-success/25">
              Concluído
            </span>
          ) : (
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-full text-xs font-medium",
                priorityMeta.badgeClassName,
              )}
            >
              {priorityMeta.label}
            </span>
          )}

          {dragHandle ?? (
            <span
              className="inline-flex items-center justify-center p-1 -m-1 text-outline/60 shrink-0"
              aria-hidden="true"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </div>

      {/* Title */}
      <h3 className="font-title text-[15px] font-semibold leading-[22px] text-on-surface break-words tracking-[-0.01em]">
        {card.title}
      </h3>

      {/* Description (2 lines truncated) */}
      {card.description.trim().length > 0 ? (
        <p className="text-xs leading-[18px] text-on-surface-variant line-clamp-2 break-words">
          {card.description}
        </p>
      ) : null}

      {/* Compact Tags */}
      {visibleTags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {visibleTags.map((tag) => (
            <span
              key={tag.id}
              className="text-[11px] font-medium text-on-surface-variant bg-white/[0.06] px-2 py-0.5 rounded-md"
            >
              #{tag.name}
            </span>
          ))}
          {extraTags > 0 ? (
            <span className="text-[11px] font-medium text-outline bg-white/[0.06] px-2 py-0.5 rounded-md tabular-nums">
              +{extraTags}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Footer: Tasks Progress + Goal */}
      {totalTasks > 0 || card.goal ? (
        <div className="pt-2.5 border-t border-outline-variant flex flex-col gap-1.5">
          {totalTasks > 0 ? (
            <>
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "text-xs tabular-nums",
                    isDone || progressPct === 100
                      ? "text-success font-medium"
                      : "text-on-surface-variant",
                  )}
                >
                  {doneTasks}/{totalTasks}{" "}
                  {totalTasks === 1 ? "tarefa" : "tarefas"}
                </span>
                <span
                  className={cn(
                    "text-xs font-medium tabular-nums",
                    isDone || progressPct === 100
                      ? "text-success"
                      : progressPct > 0
                        ? "text-primary"
                        : "text-outline",
                  )}
                >
                  {progressPct}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className={cn(
                    "h-full w-full origin-left rounded-full transition-transform duration-200 ease-out",
                    isDone || progressPct === 100
                      ? "bg-success"
                      : "bg-accent",
                  )}
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
              </div>
            </>
          ) : null}

          {card.goal ? (
            <div className="flex items-center gap-1.5 text-on-surface-variant pt-0.5 min-w-0">
              <Flag
                className="h-3.5 w-3.5 text-primary shrink-0"
                aria-hidden="true"
              />
              <span className="text-xs truncate">{card.goal.title}</span>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export interface KanbanCardProps {
  card: CardDTO;
  onSelect: (card: CardDTO) => void;
}

export function KanbanCard({ card, onSelect }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: {
      type: "card",
      card,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const dragHandle = (
    <button
      type="button"
      {...attributes}
      {...listeners}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        listeners?.onKeyDown?.(event);
      }}
      aria-label={`Mover cartão ${card.title}`}
      className="inline-flex items-center justify-center p-1 -m-1 rounded-md text-outline hover:text-on-surface hover:bg-white/[0.08] cursor-grab active:cursor-grabbing transition-colors shrink-0"
    >
      <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      role="button"
      tabIndex={0}
      aria-label={`Abrir cartão ${card.title}`}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) {
          return;
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(card);
        }
      }}
      className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <KanbanCardSurface
        card={card}
        isDragging={isDragging}
        dragHandle={dragHandle}
        onClick={() => onSelect(card)}
      />
    </div>
  );
}
