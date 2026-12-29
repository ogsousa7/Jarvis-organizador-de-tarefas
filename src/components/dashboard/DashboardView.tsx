"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileJson,
  FileSpreadsheet,
  Flag,
  Lightbulb,
  Timer,
} from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { calculateFocusStats, type FocusStats } from "@/features/focus/stats";
import { KANBAN_COLUMNS } from "@/lib/constants";
import {
  cn,
  formatHeaderDateBr,
  getDaysSince,
  getGreetingByHourBr,
  hexToRgba,
} from "@/lib/utils";
import type {
  CardDTO,
  CardStatus,
  CategoryDTO,
  FocusSessionDTO,
  GoalDTO,
} from "@/types/domain";

export interface DashboardViewProps {
  cards: CardDTO[];
  goals: GoalDTO[];
  categories: CategoryDTO[];
  initialFocusStats?: FocusStats;
  initialFocusSessions?: FocusSessionDTO[];
  serverNowIso: string;
}

interface CategorySlice {
  id: string;
  name: string;
  color: string;
  count: number;
  percentage: number;
}

export function DashboardView({
  cards,
  goals,
  categories,
  initialFocusStats,
  initialFocusSessions = [],
  serverNowIso,
}: DashboardViewProps) {
  const [now, setNow] = useState<Date>(() => new Date(serverNowIso));
  const [prevServerNowIso, setPrevServerNowIso] = useState(serverNowIso);
  if (serverNowIso !== prevServerNowIso) {
    setPrevServerNowIso(serverNowIso);
    setNow(new Date(serverNowIso));
  }
  const [hoveredStatus, setHoveredStatus] = useState<CardStatus | null>(null);
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(
    null,
  );

  // Refresh clock periodically on the client without triggering synchronous setState in effect
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const greeting = getGreetingByHourBr(now);
  const headerDate = formatHeaderDateBr(now);

  const focusStats = useMemo(
    () => initialFocusStats ?? calculateFocusStats(initialFocusSessions, now),
    [initialFocusSessions, initialFocusStats, now],
  );

  const stats = useMemo(() => {
    const allTasks = cards.flatMap((card) => card.tasks);
    const totalTasks = allTasks.length;
    const doneTasks = allTasks.filter((task) => task.done).length;
    const taskCompletionRate =
      totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    // Pending priority tasks = incomplete tasks inside HIGH priority non-DONE cards
    // (fallback: if no high-priority tasks, count high-priority active cards)
    const highPriorityPendingTasks = cards
      .filter((card) => card.status !== "DONE" && card.priority === "HIGH")
      .reduce(
        (acc, card) => acc + card.tasks.filter((task) => !task.done).length,
        0,
      );

    const pendingTasksTotal = totalTasks - doneTasks;
    const priorityHeadlineCount =
      highPriorityPendingTasks > 0
        ? highPriorityPendingTasks
        : pendingTasksTotal;

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const cutoffTime = now.getTime() - sevenDaysMs;

    const capturedThisWeek = cards.filter(
      (card) => new Date(card.createdAt).getTime() >= cutoffTime,
    ).length;

    const activeGoals = goals.filter((goal) => goal.status === "ACTIVE");
    const avgGoalProgress =
      activeGoals.length > 0
        ? Math.round(
            activeGoals.reduce((acc, g) => acc + g.progress.percentage, 0) /
              activeGoals.length,
          )
        : 0;

    const inProgressCards = cards.filter(
      (card) => card.status === "IN_PROGRESS",
    );

    const focusSuggestions = cards
      .filter((card) => card.status !== "DONE")
      .sort((a, b) => {
        const weight = { HIGH: 3, MEDIUM: 2, LOW: 1 };
        return weight[b.priority] - weight[a.priority];
      })
      .slice(0, 2);

    const statusCounts: Record<CardStatus, number> = {
      IDEA: 0,
      VALIDATING: 0,
      IN_PROGRESS: 0,
      DONE: 0,
    };
    for (const card of cards) {
      statusCounts[card.status] += 1;
    }

    const maxStatusCount = Math.max(
      1,
      statusCounts.IDEA,
      statusCounts.VALIDATING,
      statusCounts.IN_PROGRESS,
      statusCounts.DONE,
    );

    // Category distribution
    const countByCategoryId = new Map<string, number>();
    let uncategorizedCount = 0;
    for (const card of cards) {
      if (card.categoryId) {
        countByCategoryId.set(
          card.categoryId,
          (countByCategoryId.get(card.categoryId) ?? 0) + 1,
        );
      } else {
        uncategorizedCount += 1;
      }
    }

    const totalCards = cards.length;
    const slices: CategorySlice[] = categories
      .map((cat) => {
        const count = countByCategoryId.get(cat.id) ?? 0;
        return {
          id: cat.id,
          name: cat.name,
          color: cat.color,
          count,
          percentage:
            totalCards > 0 ? Math.round((count / totalCards) * 100) : 0,
        };
      })
      .filter((slice) => slice.count > 0);

    if (uncategorizedCount > 0) {
      slices.push({
        id: "uncategorized",
        name: "Sem categoria",
        color: "var(--jarvis-outline)",
        count: uncategorizedCount,
        percentage:
          totalCards > 0
            ? Math.round((uncategorizedCount / totalCards) * 100)
            : 0,
      });
    }

    slices.sort((a, b) => b.count - a.count);

    // Stale ideas (> 7 days since updatedAt and not DONE)
    const staleCards = cards
      .filter(
        (card) => card.status !== "DONE" && getDaysSince(card.updatedAt, now) > 7,
      )
      .map((card) => ({
        card,
        daysStalled: getDaysSince(card.updatedAt, now),
      }))
      .sort((a, b) => b.daysStalled - a.daysStalled);

    return {
      totalCards,
      totalTasks,
      doneTasks,
      taskCompletionRate,
      priorityHeadlineCount,
      highPriorityPendingTasks,
      capturedThisWeek,
      activeGoalsCount: activeGoals.length,
      avgGoalProgress,
      inProgressCount: inProgressCards.length,
      focusSuggestions,
      statusCounts,
      maxStatusCount,
      categorySlices: slices,
      staleCards,
    };
  }, [cards, categories, goals, now]);

  const activeStatusMeta = hoveredStatus
    ? KANBAN_COLUMNS.find((col) => col.status === hoveredStatus)
    : null;

  const donutCircumference = 2 * Math.PI * 40;
  const donutSegments = useMemo(() => {
    const total = stats.totalCards;
    if (total === 0) {
      return [];
    }
    let cumulative = 0;
    return stats.categorySlices.map((slice) => {
      const length = (slice.count / total) * donutCircumference;
      const offset = -cumulative;
      cumulative += length;
      return {
        ...slice,
        dashArray: `${length} ${donutCircumference}`,
        dashOffset: offset,
      };
    });
  }, [donutCircumference, stats.categorySlices, stats.totalCards]);

  const hoveredSlice = hoveredCategoryId
    ? stats.categorySlices.find((item) => item.id === hoveredCategoryId) ?? null
    : null;

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 min-h-full">
      {/* Horizontal Hero Banner with exclusive /images/jarvis-hero-face-hud.jpg */}
      <header className="relative rounded-lg overflow-hidden border border-primary/40 bg-surface-container-lowest min-h-[196px] sm:min-h-[216px] flex items-center">
        <Image
          src="/images/jarvis-hero-face-hud.jpg"
          alt="Rosto holográfico tático do JARVIS no painel de controle"
          width={1344}
          height={756}
          sizes="100vw"
          priority
          className="absolute inset-0 h-full w-full object-cover object-[right_22%] opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-surface-container-lowest via-surface-container-lowest/85 via-55% to-surface-container-lowest/15"
        />

        <div className="relative z-10 w-full px-5 sm:px-7 py-6 flex flex-col items-start gap-4 max-w-2xl">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full bg-primary-container"
                aria-hidden="true"
              />
              <span className="font-mono text-xs text-primary">
                Resumo tático • {headerDate}
              </span>
            </div>

            <h1 className="font-headline text-2xl sm:text-[28px] font-bold leading-tight tracking-tight text-on-surface">
              {greeting}, Elias.{" "}
              {stats.priorityHeadlineCount > 0 ? (
                <>
                  Você tem{" "}
                  <span className="text-primary tabular-nums">
                    {stats.priorityHeadlineCount}
                  </span>{" "}
                  {stats.highPriorityPendingTasks > 0
                    ? stats.priorityHeadlineCount === 1
                      ? "tarefa prioritária pendente."
                      : "tarefas prioritárias pendentes."
                    : stats.priorityHeadlineCount === 1
                      ? "tarefa pendente."
                      : "tarefas pendentes."}
                </>
              ) : (
                "Todas as tarefas do painel estão em dia."
              )}
            </h1>

            <p className="text-sm text-on-surface-variant leading-relaxed">
              {stats.focusSuggestions.length > 0 ? (
                <>
                  Foco sugerido:{" "}
                  <span className="text-on-surface font-medium">
                    {stats.focusSuggestions.map((c) => c.title).join(" • ")}
                  </span>
                </>
              ) : (
                "Capture novas ideias no Quadro para manter sua fila de execução abastecida."
              )}
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-sm bg-primary-container text-on-primary-container px-4 py-2 text-sm font-medium hover:bg-primary hover:text-on-primary transition-colors duration-100"
          >
            <span>Abrir Quadro</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Asymmetric KPI Row (12 columns) */}
      <section
        aria-label="Indicadores principais"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-4 items-stretch"
      >
        {/* Featured KPI: Tarefas concluídas */}
        <article className="sm:col-span-2 xl:col-span-4 h-full rounded-md bg-surface-container border border-primary/40 p-4 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-primary">
              Tarefas concluídas
            </h2>
            <CheckCircle2
              className="h-[18px] w-[18px] text-success shrink-0"
              aria-hidden="true"
            />
          </header>
          <div className="flex items-end justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <p className="font-headline text-[28px] font-bold leading-none text-on-surface tabular-nums">
                {stats.doneTasks}
              </p>
              <span className="font-mono text-xs text-success tabular-nums">
                {stats.taskCompletionRate}% de {stats.totalTasks}
              </span>
            </div>

            {stats.doneTasks > 0 ? (
              <svg
                width="72"
                height="24"
                viewBox="0 0 72 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <polyline
                  points="2,20 14,16 26,18 38,9 50,12 62,7 70,5"
                  stroke="var(--jarvis-success)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : null}
          </div>
        </article>

        {/* Ideias capturadas na semana */}
        <article className="xl:col-span-2 h-full rounded-md bg-surface-container-low border border-outline-variant p-4 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-on-surface-variant">
              Ideias na semana
            </h2>
            <Lightbulb
              className="h-[18px] w-[18px] text-primary shrink-0"
              aria-hidden="true"
            />
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[28px] font-bold leading-none text-on-surface tabular-nums">
              {stats.capturedThisWeek}
            </p>
            <span className="font-mono text-xs text-on-surface-variant tabular-nums">
              {stats.totalCards} total
            </span>
          </div>
        </article>

        {/* Objetivos em andamento */}
        <article className="xl:col-span-3 h-full rounded-md bg-surface-container-low border border-outline-variant p-4 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-on-surface-variant">
              Objetivos em andamento
            </h2>
            <Flag
              className="h-[18px] w-[18px] text-warning shrink-0"
              aria-hidden="true"
            />
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[28px] font-bold leading-none text-on-surface tabular-nums">
              {stats.activeGoalsCount}
            </p>
            <span className="font-mono text-xs text-warning tabular-nums">
              {stats.avgGoalProgress}% média
            </span>
          </div>
        </article>

        {/* Telemetria real de foco */}
        <article className="xl:col-span-3 h-full rounded-md bg-surface-container-low border border-outline-variant p-4 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-on-surface-variant">
              Foco na semana
            </h2>
            <Timer
              className="h-[18px] w-[18px] text-primary-container shrink-0"
              aria-hidden="true"
            />
          </header>
          <div className="flex items-end justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-baseline gap-1.5">
                <p className="font-headline text-[28px] font-bold leading-none text-on-surface tabular-nums">
                  {focusStats.focusSessionsThisWeek}
                </p>
                <span className="font-mono text-xs text-primary tabular-nums">
                  {focusStats.focusSessionsThisWeek === 1 ? "bloco" : "blocos"}
                </span>
              </div>
              <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                {focusStats.totalFocusMinutes} min totais
                {focusStats.currentStreakDays > 0
                  ? ` • ${focusStats.currentStreakDays}d seq.`
                  : ""}
              </span>
            </div>
            <Link
              href="/foco"
              className="inline-flex items-center gap-1 rounded-sm bg-surface-container-high border border-outline-variant px-2.5 py-1 text-xs font-medium text-primary hover:border-primary/50 transition-colors shrink-0"
            >
              <span>Focar</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </section>

      {/* Interactive Charts Row */}
      <section
        aria-label="Gráficos de produtividade"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        {/* Interactive Bar Chart: Cartões por status */}
        <article className="lg:col-span-7 h-full rounded-md bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-title text-[15px] font-semibold text-on-surface">
                Cartões por status
              </h2>
              <p className="text-xs text-on-surface-variant">
                Fluxo atual do Kanban • {stats.capturedThisWeek}{" "}
                {stats.capturedThisWeek === 1
                  ? "ideia criada"
                  : "ideias criadas"}{" "}
                nos últimos 7 dias
              </p>
            </div>

            <div className="rounded-sm bg-surface-container-lowest border border-primary/35 px-3 py-1 flex items-center gap-2">
              <span
                className="w-1.5 h-1.5 rounded-full bg-primary-container"
                aria-hidden="true"
              />
              <span className="font-mono text-xs text-primary tabular-nums">
                {activeStatusMeta
                  ? `${activeStatusMeta.label}: ${stats.statusCounts[activeStatusMeta.status]} ${
                      stats.statusCounts[activeStatusMeta.status] === 1
                        ? "cartão"
                        : "cartões"
                    }`
                  : `Total: ${stats.totalCards} cartões`}
              </span>
            </div>
          </div>

          {stats.totalCards === 0 ? (
            <EmptyState
              compact
              title="Sem cartões para exibir"
              description="Crie seu primeiro cartão no Quadro para visualizar o fluxo por status."
            />
          ) : (
            <div className="grid grid-cols-4 gap-3 sm:gap-5 items-end h-48 pt-4 border-b border-outline-variant pb-3">
              {KANBAN_COLUMNS.map((column) => {
                const count = stats.statusCounts[column.status];
                const barHeightPct = Math.max(
                  8,
                  Math.round((count / stats.maxStatusCount) * 100),
                );
                const isHighlighted = hoveredStatus === column.status;
                const barFillClass =
                  column.status === "DONE"
                    ? "bg-success/80 border-success"
                    : column.status === "IN_PROGRESS"
                      ? "bg-primary-container border-primary"
                      : column.status === "VALIDATING"
                        ? "bg-warning/75 border-warning"
                        : "bg-primary/35 border-primary/50";

                return (
                  <button
                    key={column.status}
                    type="button"
                    onMouseEnter={() => setHoveredStatus(column.status)}
                    onMouseLeave={() => setHoveredStatus(null)}
                    onFocus={() => setHoveredStatus(column.status)}
                    onBlur={() => setHoveredStatus(null)}
                    aria-label={`${column.label}: ${count} cartões`}
                    className="flex flex-col items-center justify-end gap-2 h-full group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                  >
                    <span
                      className={cn(
                        "font-mono text-xs px-1.5 py-0.5 rounded-sm tabular-nums transition-colors",
                        isHighlighted
                          ? "text-primary bg-primary/15 border border-primary/40"
                          : "text-on-surface-variant",
                      )}
                    >
                      {count}
                    </span>

                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className={cn(
                          "w-full max-w-14 h-full origin-bottom rounded-t-sm border transition-transform duration-150",
                          barFillClass,
                          isHighlighted ? "opacity-100" : "opacity-85",
                        )}
                        style={{
                          transform: `scaleY(${barHeightPct / 100}) scaleX(${isHighlighted ? 1.05 : 1})`,
                        }}
                      />
                    </div>

                    <span
                      className={cn(
                        "font-mono text-[11px] sm:text-xs truncate max-w-full transition-colors",
                        isHighlighted ? "text-primary" : "text-outline",
                      )}
                    >
                      {column.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </article>

        {/* Interactive Donut Chart: Distribuição por categoria */}
        <article className="lg:col-span-5 h-full rounded-md bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-[15px] font-semibold text-on-surface">
              Cartões por categoria
            </h2>
            <span className="font-mono text-xs text-on-surface-variant tabular-nums">
              {stats.totalCards} total
            </span>
          </div>

          {stats.categorySlices.length === 0 ? (
            <EmptyState
              compact
              title="Nenhuma categoria usada ainda"
              description="Classifique seus cartões por categoria para acompanhar o equilíbrio entre estudos, conteúdo e negócio."
            />
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
              <svg
                width="116"
                height="116"
                viewBox="0 0 108 108"
                fill="none"
                role="img"
                aria-label={`Distribuição de ${stats.totalCards} cartões por categoria`}
                className="shrink-0"
              >
                <circle
                  cx="54"
                  cy="54"
                  r="40"
                  stroke="var(--jarvis-surface-container-high)"
                  strokeWidth="12"
                />
                {donutSegments.map((segment) => {
                  const isActive =
                    hoveredCategoryId === null ||
                    hoveredCategoryId === segment.id;
                  return (
                    <circle
                      key={segment.id}
                      cx="54"
                      cy="54"
                      r="40"
                      stroke={segment.color}
                      strokeWidth={hoveredCategoryId === segment.id ? "14" : "12"}
                      strokeDasharray={segment.dashArray}
                      strokeDashoffset={segment.dashOffset}
                      transform="rotate(-90 54 54)"
                      opacity={isActive ? 1 : 0.3}
                      className="transition-all duration-150 cursor-pointer"
                      onMouseEnter={() => setHoveredCategoryId(segment.id)}
                      onMouseLeave={() => setHoveredCategoryId(null)}
                    />
                  );
                })}
                <text
                  x="54"
                  y="52"
                  textAnchor="middle"
                  fill="var(--jarvis-on-surface)"
                  fontFamily="var(--font-space-grotesk), sans-serif"
                  fontSize="18"
                  fontWeight="700"
                >
                  {hoveredSlice ? hoveredSlice.count : stats.totalCards}
                </text>
                <text
                  x="54"
                  y="66"
                  textAnchor="middle"
                  fill="var(--jarvis-outline)"
                  fontFamily="var(--font-geist-mono), monospace"
                  fontSize="10"
                >
                  {hoveredSlice ? `${hoveredSlice.percentage}%` : "cartões"}
                </text>
              </svg>

              <div className="flex-1 w-full flex flex-col gap-2">
                {stats.categorySlices.map((slice) => {
                  const isActive = hoveredCategoryId === slice.id;
                  return (
                    <button
                      key={slice.id}
                      type="button"
                      onMouseEnter={() => setHoveredCategoryId(slice.id)}
                      onMouseLeave={() => setHoveredCategoryId(null)}
                      onFocus={() => setHoveredCategoryId(slice.id)}
                      onBlur={() => setHoveredCategoryId(null)}
                      className={cn(
                        "flex items-center justify-between gap-2 px-2 py-1 rounded-sm text-left transition-colors cursor-pointer",
                        isActive
                          ? "bg-surface-container-high"
                          : "hover:bg-surface-container",
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: slice.color }}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-medium text-on-surface truncate">
                          {slice.name}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-on-surface-variant tabular-nums shrink-0">
                        {slice.count} ({slice.percentage}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </article>
      </section>

      {/* Stale Ideas Section (> 7 days) */}
      <section
        aria-label="Ideias paradas há mais de 7 dias"
        className="rounded-md bg-surface-container-low border border-outline-variant p-5 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock
              className="h-[18px] w-[18px] text-warning shrink-0"
              aria-hidden="true"
            />
            <h2 className="font-title text-[15px] font-semibold text-on-surface">
              Ideias paradas há mais de 7 dias
            </h2>
          </div>

          <span
            className={cn(
              "font-mono text-xs px-2.5 py-0.5 rounded-sm border tabular-nums",
              stats.staleCards.length > 0
                ? "text-warning bg-warning/10 border-warning/30"
                : "text-success bg-success/10 border-success/30",
            )}
          >
            {stats.staleCards.length}{" "}
            {stats.staleCards.length === 1 ? "pendente" : "pendentes"}
          </span>
        </div>

        {stats.staleCards.length === 0 ? (
          <div className="rounded-sm bg-surface-container-lowest border border-outline-variant px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2
                className="h-5 w-5 text-success shrink-0"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-medium text-on-surface">
                  Tudo em movimento
                </p>
                <p className="text-xs text-on-surface-variant">
                  Nenhuma ideia ou tarefa ficou sem atualização nos últimos 7
                  dias.
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
            >
              <span>Ir para o Quadro</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {stats.staleCards.map(({ card, daysStalled }) => (
              <div
                key={card.id}
                className="rounded-sm bg-surface-container-lowest border border-outline-variant px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  {card.category ? (
                    <span
                      className="px-2 py-0.5 rounded-sm text-xs font-medium shrink-0"
                      style={{
                        color: card.category.color,
                        backgroundColor: hexToRgba(card.category.color, 0.14),
                      }}
                    >
                      {card.category.name}
                    </span>
                  ) : null}
                  <span className="font-title text-sm font-semibold text-on-surface truncate">
                    {card.title}
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <span
                    className={cn(
                      "font-mono text-xs tabular-nums",
                      daysStalled >= 14 ? "text-danger" : "text-warning",
                    )}
                  >
                    parada há {daysStalled} dias
                  </span>
                  <Link
                    href={`/?cardId=${encodeURIComponent(card.id)}`}
                    className="inline-flex items-center gap-1 rounded-sm bg-surface-container-high text-on-surface border border-outline-variant px-3 py-1 text-xs font-medium hover:border-primary/50 hover:text-primary transition-colors duration-100"
                  >
                    <span>Revisar</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quick Data Export Footer Bar */}
      <footer
        aria-label="Exportação de dados"
        className="rounded-md bg-surface-container-low border border-outline-variant px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-sm bg-primary/10 border border-primary/30 flex items-center justify-center shrink-0">
            <Download className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="font-title text-sm font-semibold text-on-surface">
              Exportar dados do JARVIS
            </h2>
            <p className="text-xs text-on-surface-variant">
              Baixe um snapshot completo em JSON ou a tabela de cartões em CSV
              pronta para Excel e Pandas.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/api/export?format=json"
            download
            className="inline-flex items-center gap-1.5 rounded-sm bg-surface-container-high text-on-surface border border-outline-variant px-3.5 py-2 text-xs font-medium hover:border-primary/50 hover:text-primary transition-colors duration-100"
          >
            <FileJson className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Exportar JSON</span>
          </a>
          <a
            href="/api/export?format=csv"
            download
            className="inline-flex items-center gap-1.5 rounded-sm bg-surface-container-high text-on-surface border border-outline-variant px-3.5 py-2 text-xs font-medium hover:border-success/50 hover:text-success transition-colors duration-100"
          >
            <FileSpreadsheet
              className="h-3.5 w-3.5 text-success"
              aria-hidden="true"
            />
            <span>Exportar CSV</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
