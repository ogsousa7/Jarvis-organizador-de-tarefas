"use client";

import { Flag, RotateCcw, Search, Tag } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/utils";
import type { CategoryDTO, GoalDTO } from "@/types/domain";

export interface BoardFilterState {
  search: string;
  categoryId: string;
  tag: string;
  goalId: string;
}

export interface BoardFiltersProps {
  filters: BoardFilterState;
  categories: CategoryDTO[];
  goals: GoalDTO[];
  availableTags: string[];
  onChange: (next: BoardFilterState) => void;
  onClear: () => void;
}

export function BoardFilters({
  filters,
  categories,
  goals,
  availableTags,
  onChange,
  onClear,
}: BoardFiltersProps) {
  const hasActiveFilter =
    filters.search.trim().length > 0 ||
    filters.categoryId.length > 0 ||
    filters.tag.length > 0 ||
    filters.goalId.length > 0;

  return (
    <section
      aria-label="Filtros do quadro"
      className="flex flex-col xl:flex-row xl:items-center justify-between gap-3"
    >
      {/* Left: Search + Category Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex items-center w-full sm:w-64">
          <Search
            className="h-4 w-4 text-outline absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.search}
            onChange={(event) =>
              onChange({ ...filters, search: event.target.value })
            }
            aria-label="Buscar cartões"
            placeholder="Buscar ideias ou tarefas…"
            className="w-full rounded-sm bg-surface-container-lowest border border-outline-variant pl-9 pr-3 py-1.5 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-100"
          />
        </div>

        {/* Category Filter Chips */}
        <button
          type="button"
          aria-pressed={filters.categoryId === ""}
          onClick={() => onChange({ ...filters, categoryId: "" })}
          className={cn(
            "inline-flex items-center rounded-sm px-3 py-1.5 text-xs font-medium border transition-colors duration-100 cursor-pointer",
            filters.categoryId === ""
              ? "bg-primary/15 text-primary border-primary/40"
              : "bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container-high hover:text-on-surface",
          )}
        >
          Todas
        </button>

        {categories.map((category) => {
          const selected = filters.categoryId === category.id;
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onChange({
                  ...filters,
                  categoryId: selected ? "" : category.id,
                })
              }
              className={cn(
                "inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium border transition-colors duration-100 cursor-pointer",
                selected
                  ? "bg-primary/15 text-primary border-primary/40"
                  : "bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container-high hover:text-on-surface",
              )}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: category.color }}
                aria-hidden="true"
              />
              <span>{category.name}</span>
            </button>
          );
        })}
      </div>

      {/* Right: Tag & Goal Dropdowns + Clear */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex items-center">
          <Tag
            className="h-3.5 w-3.5 text-outline absolute left-2.5 pointer-events-none"
            aria-hidden="true"
          />
          <Select
            aria-label="Filtrar por tag"
            value={filters.tag}
            onChange={(event) =>
              onChange({ ...filters, tag: event.target.value })
            }
            className="w-40 pl-8 py-1.5 text-xs bg-surface-container-low"
          >
            <option value="">Tag: Todas</option>
            {availableTags.map((tagName) => (
              <option key={tagName} value={tagName}>
                #{tagName}
              </option>
            ))}
          </Select>
        </div>

        <div className="relative flex items-center">
          <Flag
            className="h-3.5 w-3.5 text-outline absolute left-2.5 pointer-events-none"
            aria-hidden="true"
          />
          <Select
            aria-label="Filtrar por objetivo"
            value={filters.goalId}
            onChange={(event) =>
              onChange({ ...filters, goalId: event.target.value })
            }
            className="w-48 pl-8 py-1.5 text-xs bg-surface-container-low"
          >
            <option value="">Objetivo: Todos</option>
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.title}
              </option>
            ))}
          </Select>
        </div>

        {hasActiveFilter ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-medium text-primary bg-primary/10 border border-primary/30 hover:bg-primary/20 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Limpar filtros</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
