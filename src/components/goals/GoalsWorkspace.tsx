"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import {
  ArrowRight,
  Flag,
  Link2,
  Pencil,
  Plus,
  TrendingUp,
} from "lucide-react";
import { GoalFormModal } from "@/components/goals/GoalFormModal";
import { ProgressRingSvg } from "@/components/goals/ProgressRingSvg";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { GOAL_STATUS_META } from "@/lib/constants";
import { cn, formatShortDateBr } from "@/lib/utils";
import type { GoalDTO, GoalStatus } from "@/types/domain";

export interface GoalsWorkspaceProps {
  initialGoals: GoalDTO[];
}

type StatusFilter = "ALL" | GoalStatus;

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: StatusFilter;
  label: string;
}> = [
  { value: "ALL", label: "Todos" },
  { value: "ACTIVE", label: "Ativos" },
  { value: "COMPLETED", label: "Concluídos" },
  { value: "PAUSED", label: "Pausados" },
];

function getRingTone(goal: GoalDTO): "primary" | "success" | "warning" {
  if (goal.status === "COMPLETED" || goal.progress.percentage >= 80) {
    return "success";
  }
  if (goal.status === "PAUSED" || goal.progress.percentage < 35) {
    return "warning";
  }
  return "primary";
}

export function GoalsWorkspace({ initialGoals }: GoalsWorkspaceProps) {
  const [goals, setGoals] = useState<GoalDTO[]>(initialGoals);
  const [prevInitialGoals, setPrevInitialGoals] = useState(initialGoals);
  if (initialGoals !== prevInitialGoals) {
    setPrevInitialGoals(initialGoals);
    setGoals(initialGoals);
  }
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalDTO | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const reloadGoals = useCallback(async () => {
    setSyncError(null);
    try {
      const fresh = await apiRequest<GoalDTO[]>("/api/goals");
      setGoals(fresh);
    } catch (error) {
      setSyncError(
        error instanceof ApiClientError
          ? error.message
          : "Não foi possível atualizar os objetivos.",
      );
    }
  }, []);

  const filteredGoals = useMemo(() => {
    const matching =
      statusFilter === "ALL"
        ? goals
        : goals.filter((goal) => goal.status === statusFilter);

    // Keep active goals prioritized first so the featured card is meaningful
    return [...matching].sort((a, b) => {
      if (a.status === "ACTIVE" && b.status !== "ACTIVE") {
        return -1;
      }
      if (a.status !== "ACTIVE" && b.status === "ACTIVE") {
        return 1;
      }
      return b.progress.totalCards - a.progress.totalCards;
    });
  }, [goals, statusFilter]);

  const metrics = useMemo(() => {
    const activeGoals = goals.filter((goal) => goal.status === "ACTIVE");
    const avgProgress =
      goals.length > 0
        ? Math.round(
            goals.reduce((acc, item) => acc + item.progress.percentage, 0) /
              goals.length,
          )
        : 0;
    const totalLinkedCards = goals.reduce(
      (acc, item) => acc + item.progress.totalCards,
      0,
    );

    return {
      activeCount: activeGoals.length,
      avgProgress,
      totalLinkedCards,
    };
  }, [goals]);

  const openCreateModal = () => {
    setEditingGoal(null);
    setModalOpen(true);
  };

  const openEditModal = (goal: GoalDTO) => {
    setEditingGoal(goal);
    setModalOpen(true);
  };

  const handleSaved = (saved: GoalDTO, isNew: boolean) => {
    if (isNew) {
      setGoals((prev) => [saved, ...prev]);
    } else {
      setGoals((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item)),
      );
    }
  };

  const handleDeleted = (goalId: string) => {
    setGoals((prev) => prev.filter((item) => item.id !== goalId));
  };

  const featuredGoal = filteredGoals[0] ?? null;
  const remainingGoals = filteredGoals.slice(1);

  return (
    <div className="flex flex-col gap-6 p-5 sm:p-7 min-h-full">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[26px] sm:text-[30px] font-bold leading-tight tracking-[-0.02em] text-on-surface">
            Objetivos
          </h1>
          <p className="text-sm text-on-surface-variant">
            Metas conectadas aos seus cartões e tarefas diárias.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={openCreateModal}
          className="rounded-full px-4"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Novo objetivo</span>
        </Button>
      </header>

      {/* Summary Strip */}
      <section
        aria-label="Resumo de objetivos"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch"
      >
        <div className="h-full rounded-2xl bg-surface-container-low border border-outline-variant p-5 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              Objetivos em andamento
            </span>
            <span className="font-headline text-2xl font-bold text-on-surface tabular-nums">
              {metrics.activeCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
            <Flag className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
        </div>

        <div className="h-full rounded-2xl bg-surface-container-low border border-outline-variant p-5 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              Progresso médio
            </span>
            <span className="font-headline text-2xl font-bold text-primary tabular-nums">
              {metrics.avgProgress}%
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan/15 flex items-center justify-center shrink-0">
            <TrendingUp className="h-5 w-5 text-cyan" aria-hidden="true" />
          </div>
        </div>

        <div className="h-full rounded-2xl bg-surface-container-low border border-outline-variant p-5 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-on-surface-variant">
              Cartões vinculados
            </span>
            <span className="font-headline text-2xl font-bold text-on-surface tabular-nums">
              {metrics.totalLinkedCards}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-warning/15 flex items-center justify-center shrink-0">
            <Link2 className="h-5 w-5 text-warning" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      {goals.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTER_OPTIONS.map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(option.value)}
                className={cn(
                  "inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-medium border transition-all duration-150 cursor-pointer",
                  active
                    ? "bg-accent/18 text-primary border-accent/35"
                    : "bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container hover:text-on-surface",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {syncError ? (
        <ErrorState message={syncError} onRetry={() => void reloadGoals()} />
      ) : null}

      {/* Empty States or Asymmetric Grid */}
      {goals.length === 0 ? (
        <EmptyState
          title="Defina seu primeiro objetivo"
          description="Conecte cartões do quadro a objetivos claros com prazo para acompanhar sua evolução em tempo real."
          imageAlt="Núcleo JARVIS aguardando o primeiro objetivo cadastrado"
          action={
            <Button
              variant="primary"
              size="md"
              onClick={openCreateModal}
              className="rounded-full"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Criar primeiro objetivo
            </Button>
          }
        />
      ) : filteredGoals.length === 0 ? (
        <EmptyState
          compact
          title="Nenhum objetivo com esse status"
          description="Altere o filtro acima para visualizar seus outros objetivos ou crie um novo."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setStatusFilter("ALL")}
              className="rounded-full"
            >
              Mostrar todos
            </Button>
          }
        />
      ) : (
        <section
          aria-label="Grade de objetivos"
          className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch"
        >
          {/* Featured Primary Goal (2 columns wide on desktop) */}
          {featuredGoal ? (
            <article className="relative overflow-hidden lg:col-span-2 h-full rounded-2xl bg-surface-container border border-white/[0.10] p-6 flex flex-col justify-between gap-5 shadow-[0_2px_10px_rgba(0,0,0,0.28)]">
              <Image
                src="/images/jarvis-hero-face-hud.jpg"
                alt=""
                aria-hidden="true"
                width={1344}
                height={756}
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[right_22%] opacity-28"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1c1c1e] via-[#1c1c1e]/92 via-58% to-[#1c1c1e]/35"
              />

              <div className="relative z-10 flex flex-col sm:flex-row items-start justify-between gap-5">
                <div className="flex flex-col gap-3 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-cyan bg-cyan/12 border border-cyan/25 px-2.5 py-0.5 rounded-full">
                      Objetivo prioritário
                    </span>
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-full text-xs font-medium",
                        GOAL_STATUS_META[featuredGoal.status].badgeClassName,
                      )}
                    >
                      {GOAL_STATUS_META[featuredGoal.status].label}
                    </span>
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      • Prazo: {formatShortDateBr(featuredGoal.targetDate)}
                    </span>
                  </div>

                  <h2 className="font-headline text-xl sm:text-[22px] font-semibold leading-7 tracking-[-0.015em] text-on-surface">
                    {featuredGoal.title}
                  </h2>

                  {featuredGoal.description ? (
                    <p className="text-sm text-on-surface-variant leading-relaxed max-w-prose">
                      {featuredGoal.description}
                    </p>
                  ) : null}
                </div>

                <ProgressRingSvg
                  size="lg"
                  percentage={featuredGoal.progress.percentage}
                  sublabel={`${featuredGoal.progress.doneCards}/${featuredGoal.progress.totalCards}`}
                  tone={getRingTone(featuredGoal)}
                />
              </div>

              {/* Progress Summary Strip + Footer */}
              <div className="relative z-10 flex flex-col gap-3">
                <div className="rounded-xl bg-black/35 border border-white/[0.08] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-on-surface-variant tabular-nums">
                    Cartões concluídos: {featuredGoal.progress.doneCards}/
                    {featuredGoal.progress.totalCards}
                  </span>
                  <span className="text-xs font-medium text-primary tabular-nums">
                    Tarefas concluídas: {featuredGoal.progress.doneTasks}/
                    {featuredGoal.progress.totalTasks}
                  </span>
                </div>

                <footer className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-separator">
                  <button
                    type="button"
                    onClick={() => openEditModal(featuredGoal)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Editar objetivo</span>
                  </button>

                  <Link
                    href={`/?goalId=${encodeURIComponent(featuredGoal.id)}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>Ver cartões no quadro</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </footer>
              </div>
            </article>
          ) : null}

          {/* Remaining Goals */}
          {remainingGoals.map((goal) => (
            <article
              key={goal.id}
              className="h-full rounded-2xl bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-4 hover:border-white/[0.15] hover:bg-surface-container transition-all duration-150"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-2 min-w-0">
                  <span
                    className={cn(
                      "self-start px-2.5 py-0.5 rounded-full text-xs font-medium",
                      GOAL_STATUS_META[goal.status].badgeClassName,
                    )}
                  >
                    {GOAL_STATUS_META[goal.status].label}
                  </span>
                  <h2 className="font-headline text-lg font-semibold leading-6 tracking-[-0.01em] text-on-surface break-words">
                    {goal.title}
                  </h2>
                  <span className="text-xs text-on-surface-variant tabular-nums">
                    Prazo: {formatShortDateBr(goal.targetDate)}
                  </span>
                </div>

                <ProgressRingSvg
                  size="md"
                  percentage={goal.progress.percentage}
                  tone={getRingTone(goal)}
                />
              </div>

              {goal.description ? (
                <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-3">
                  {goal.description}
                </p>
              ) : (
                <p className="text-xs text-outline italic">
                  Sem descrição detalhada.
                </p>
              )}

              <footer className="flex flex-col gap-2.5 pt-3 border-t border-outline-variant">
                <div className="flex items-center justify-between text-xs text-on-surface-variant tabular-nums">
                  <span>
                    {goal.progress.doneCards}/{goal.progress.totalCards} cartões
                  </span>
                  <span>
                    {goal.progress.doneTasks}/{goal.progress.totalTasks} tarefas
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(goal)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Editar</span>
                  </button>

                  <Link
                    href={`/?goalId=${encodeURIComponent(goal.id)}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>Ver cartões</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </footer>
            </article>
          ))}
        </section>
      )}

      {/* Create / Edit Modal */}
      <GoalFormModal
        open={modalOpen}
        goal={editingGoal}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
