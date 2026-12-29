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
      className={cn(
        "flex flex-col xl:flex-row xl:items-center justify-between gap-3 transition-all duration-150",
        hasActiveFilter
          ? "liquid-glass rounded-2xl px-3.5 py-2.5"
          : "",
      )}
    >
      {/* Left: Search + Category Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex items-center w-full sm:w-64">
          <Search
            className="h-4 w-4 text-outline absolute left-3.5 pointer-events-none"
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
            className="w-full rounded-full bg-white/[0.06] border border-white/[0.10] pl-9 pr-3.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:border-accent focus:bg-white/[0.09] focus:ring-2 focus:ring-accent/25 focus:outline-none transition-all duration-150"
          />
        </div>

        {/* Category Filter Chips */}
        <button
          type="button"
          aria-pressed={filters.categoryId === ""}
          onClick={() => onChange({ ...filters, categoryId: "" })}
          className={cn(
            "inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-medium border transition-all duration-150 cursor-pointer",
            filters.categoryId === ""
              ? "bg-accent/18 text-primary border-accent/35"
              : "bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container hover:text-on-surface",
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
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-all duration-150 cursor-pointer",
                selected
                  ? "bg-accent/18 text-primary border-accent/35"
                  : "bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container hover:text-on-surface",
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
            className="h-3.5 w-3.5 text-outline absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <Select
            aria-label="Filtrar por tag"
            value={filters.tag}
            onChange={(event) =>
              onChange({ ...filters, tag: event.target.value })
            }
            className="w-40 pl-8 py-1.5 text-xs rounded-full bg-surface-container-low border-outline-variant"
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
            className="h-3.5 w-3.5 text-outline absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <Select
            aria-label="Filtrar por objetivo"
            value={filters.goalId}
            onChange={(event) =>
              onChange({ ...filters, goalId: event.target.value })
            }
            className="w-48 pl-8 py-1.5 text-xs rounded-full bg-surface-container-low border-outline-variant"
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
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-primary bg-accent/15 border border-accent/30 hover:bg-accent/25 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Limpar filtros</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
