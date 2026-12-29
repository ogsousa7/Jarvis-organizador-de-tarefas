"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { calculateFocusStats, type FocusStats } from "@/features/focus/stats";
import { ApiClientError, apiRequest } from "@/lib/api-client";
import { CARD_PRIORITY_META, CARD_STATUS_LABELS } from "@/lib/constants";
import { cn, hexToRgba } from "@/lib/utils";
import type {
  CardDTO,
  FocusMode,
  FocusSessionDTO,
  TaskDTO,
} from "@/types/domain";
import { FocusTimerRing, type TimerRunState } from "./FocusTimerRing";

export interface FocusWorkspaceProps {
  initialCards: CardDTO[];
  initialSessions: FocusSessionDTO[];
  initialFocusStats?: FocusStats;
  serverNowIso: string;
}

interface ModeOption {
  mode: FocusMode;
  label: string;
  shortLabel: string;
  defaultMinutes: number;
}

interface FocusSessionsApiResponse {
  sessions: FocusSessionDTO[];
  stats: FocusStats;
}

const MODE_OPTIONS: ReadonlyArray<ModeOption> = [
  { mode: "FOCUS", label: "Foco", shortLabel: "30 min", defaultMinutes: 30 },
  {
    mode: "SHORT_BREAK",
    label: "Pausa curta",
    shortLabel: "5 min",
    defaultMinutes: 5,
  },
  {
    mode: "LONG_BREAK",
    label: "Pausa longa",
    shortLabel: "15 min",
    defaultMinutes: 15,
  },
];

const FOCUS_DURATION_PRESETS = [15, 25, 30, 45, 50] as const;

const MODE_BADGE_META: Record<
  FocusMode,
  { label: string; className: string }
> = {
  FOCUS: {
    label: "Foco",
    className: "text-primary bg-accent/15 border border-accent/25",
  },
  SHORT_BREAK: {
    label: "Pausa curta",
    className: "text-success bg-success/15 border border-success/25",
  },
  LONG_BREAK: {
    label: "Pausa longa",
    className: "text-warning bg-warning/15 border border-warning/25",
  },
};

function formatMmSs(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function formatDurationHuman(totalMinutes: number): string {
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`;
}

function formatSessionTimestampBr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  })
    .format(date)
    .replace(",", " •");
}

function playGentleChime(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      return;
    }
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    const now = ctx.currentTime;

    notes.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, now + index * 0.14);

      gain.gain.setValueAtTime(0.0001, now + index * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + index * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.14 + 0.42);

      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(now + index * 0.14);
      oscillator.stop(now + index * 0.14 + 0.45);
    });

    window.setTimeout(() => {
      void ctx.close();
    }, 1200);
  } catch {
    // Web Audio API can be blocked by browser autoplay rules; fail silently
  }
}

export function FocusWorkspace({
  initialCards,
  initialSessions,
  initialFocusStats,
  serverNowIso,
}: FocusWorkspaceProps) {
  const { toast } = useToast();

  const [cards, setCards] = useState<CardDTO[]>(initialCards);
  const [prevInitialCards, setPrevInitialCards] = useState(initialCards);

  const [sessions, setSessions] = useState<FocusSessionDTO[]>(initialSessions);
  const [prevInitialSessions, setPrevInitialSessions] =
    useState(initialSessions);

  const [now, setNow] = useState<Date>(() => new Date(serverNowIso));
  const [prevServerNowIso, setPrevServerNowIso] = useState(serverNowIso);

  const [focusStats, setFocusStats] = useState<FocusStats>(
    () =>
      initialFocusStats ??
      calculateFocusStats(initialSessions, new Date(serverNowIso)),
  );
  const [prevInitialFocusStats, setPrevInitialFocusStats] =
    useState(initialFocusStats);

  const [selectedCardId, setSelectedCardId] = useState<string>(() => {
    const firstActive = initialCards.find(
      (card) => card.status === "IN_PROGRESS",
    );
    return firstActive ? firstActive.id : "";
  });

  // React 19 prop sync for <Activity> / router refresh without setState in useEffect
  if (initialCards !== prevInitialCards) {
    setPrevInitialCards(initialCards);
    setCards(initialCards);
    if (
      selectedCardId &&
      !initialCards.some((card) => card.id === selectedCardId)
    ) {
      const nextActive = initialCards.find(
        (card) => card.status === "IN_PROGRESS",
      );
      setSelectedCardId(nextActive ? nextActive.id : "");
    }
  }

  if (serverNowIso !== prevServerNowIso) {
    setPrevServerNowIso(serverNowIso);
    setNow(new Date(serverNowIso));
  }

  if (initialSessions !== prevInitialSessions) {
    setPrevInitialSessions(initialSessions);
    setSessions(initialSessions);
    if (!initialFocusStats) {
      setFocusStats(
        calculateFocusStats(initialSessions, new Date(serverNowIso)),
      );
    }
  }

  if (initialFocusStats !== prevInitialFocusStats) {
    setPrevInitialFocusStats(initialFocusStats);
    if (initialFocusStats) {
      setFocusStats(initialFocusStats);
    }
  }

  const inProgressCards = useMemo(
    () => cards.filter((card) => card.status === "IN_PROGRESS"),
    [cards],
  );
  const otherCards = useMemo(
    () => cards.filter((card) => card.status !== "IN_PROGRESS"),
    [cards],
  );

  const [mode, setMode] = useState<FocusMode>("FOCUS");
  const [plannedMinutes, setPlannedMinutes] = useState<number>(30);
  const [remainingMs, setRemainingMs] = useState<number>(30 * 60_000);
  const [timerState, setTimerState] = useState<TimerRunState>("idle");
  const [hasUnsavedCompletion, setHasUnsavedCompletion] =
    useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>("");
  const [isSavingSession, setIsSavingSession] = useState<boolean>(false);
  const [togglingTaskIds, setTogglingTaskIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(
    null,
  );
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [isReloadingHistory, setIsReloadingHistory] = useState<boolean>(false);

  const endTimeRef = useRef<number | null>(null);
  const startedAtRef = useRef<string | null>(null);
  const completingRef = useRef<boolean>(false);
  const baseTitleRef = useRef<string | null>(null);

  // Refs synced in effects so typing notes / toggling sound / changing card never tears down setInterval
  const notesRef = useRef<string>(notes);
  const selectedCardIdRef = useRef<string>(selectedCardId);
  const soundEnabledRef = useRef<boolean>(soundEnabled);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    selectedCardIdRef.current = selectedCardId;
  }, [selectedCardId]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const totalMs = plannedMinutes * 60_000;

  const selectedCard = useMemo(
    () => cards.find((card) => card.id === selectedCardId) ?? null,
    [cards, selectedCardId],
  );

  const refreshServerHistory = useCallback(async (): Promise<boolean> => {
    try {
      const data = await apiRequest<FocusSessionsApiResponse>(
        "/api/focus/sessions?limit=30",
      );
      setSessions(data.sessions);
      setFocusStats(data.stats);
      setNow(new Date());
      setHistoryError(null);
      return true;
    } catch {
      return false;
    }
  }, []);

  const persistSession = useCallback(
    async (params: {
      completedMinutes: number;
      status: "COMPLETED" | "CANCELLED";
      playSound: boolean;
    }): Promise<boolean> => {
      if (completingRef.current) {
        return false;
      }
      completingRef.current = true;
      setIsSavingSession(true);

      if (params.playSound && soundEnabledRef.current) {
        playGentleChime();
      }

      const completionDate = new Date();

      try {
        const created = await apiRequest<FocusSessionDTO>(
          "/api/focus/sessions",
          {
            method: "POST",
            body: JSON.stringify({
              cardId: selectedCardIdRef.current || null,
              mode,
              plannedMinutes,
              completedMinutes: params.completedMinutes,
              status: params.status,
              notes: notesRef.current.trim(),
              startedAt: startedAtRef.current ?? completionDate.toISOString(),
              completedAt: completionDate.toISOString(),
            }),
          },
        );

        setNow(completionDate);
        setSessions((prev) => [created, ...prev]);
        setNotes("");
        setHistoryError(null);
        setHasUnsavedCompletion(false);

        if (mode === "FOCUS" && params.status === "COMPLETED") {
          setFocusStats((prev) => ({
            completedFocusSessions: prev.completedFocusSessions + 1,
            totalFocusMinutes:
              prev.totalFocusMinutes + params.completedMinutes,
            focusSessionsThisWeek: prev.focusSessionsThisWeek + 1,
            focusMinutesThisWeek:
              prev.focusMinutesThisWeek + params.completedMinutes,
            currentStreakDays: Math.max(1, prev.currentStreakDays),
          }));
        }

        const modeLabel = MODE_BADGE_META[mode].label;
        toast({
          variant: "success",
          title:
            mode === "FOCUS"
              ? "Bloco de foco registrado!"
              : `${modeLabel} concluída`,
          description: `${params.completedMinutes} min salvos no seu histórico do JARVIS.`,
        });

        // Reconcile untruncated server-side stats in background
        void refreshServerHistory();
        return true;
      } catch (error) {
        toast({
          variant: "error",
          title: "Não foi possível salvar a sessão",
          description:
            error instanceof ApiClientError
              ? error.message
              : "Tente novamente em alguns instantes.",
        });
        return false;
      } finally {
        setIsSavingSession(false);
        completingRef.current = false;
      }
    },
    [mode, plannedMinutes, refreshServerHistory, toast],
  );

  // Precision interval driven by endTimeRef (Date.now()) to prevent drift in background tabs
  useEffect(() => {
    if (timerState !== "running") {
      return;
    }

    const tick = () => {
      const targetEnd = endTimeRef.current;
      if (targetEnd === null) {
        return;
      }
      const nextRemaining = Math.max(0, targetEnd - Date.now());
      setRemainingMs(nextRemaining);

      if (nextRemaining <= 0) {
        endTimeRef.current = null;
        setTimerState("completed");
        setHasUnsavedCompletion(true);
        void persistSession({
          completedMinutes: plannedMinutes,
          status: "COMPLETED",
          playSound: true,
        });
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 250);
    return () => window.clearInterval(intervalId);
  }, [persistSession, plannedMinutes, timerState]);

  // Capture base document.title when timer starts running, restore when stopping/unmounting
  useEffect(() => {
    if (timerState !== "running") {
      return;
    }

    baseTitleRef.current = document.title;
    return () => {
      if (baseTitleRef.current !== null) {
        document.title = baseTitleRef.current;
        baseTitleRef.current = null;
      }
    };
  }, [timerState]);

  // Update document.title only when formatted mm:ss changes
  const formattedRunningTime =
    timerState === "running" ? formatMmSs(remainingMs) : null;

  useEffect(() => {
    if (formattedRunningTime === null) {
      return;
    }
    document.title = `${formattedRunningTime} • ${MODE_BADGE_META[mode].label} — JARVIS`;
  }, [formattedRunningTime, mode]);

  const handleSelectMode = (nextMode: FocusMode) => {
    const preset = MODE_OPTIONS.find((item) => item.mode === nextMode);
    const nextMinutes = preset ? preset.defaultMinutes : 30;
    endTimeRef.current = null;
    startedAtRef.current = null;
    setMode(nextMode);
    setPlannedMinutes(nextMinutes);
    setRemainingMs(nextMinutes * 60_000);
    setTimerState("idle");
    setHasUnsavedCompletion(false);
  };

  const handleSelectDuration = (minutes: number) => {
    const clamped = Math.max(1, Math.min(180, Math.floor(minutes)));
    endTimeRef.current = null;
    startedAtRef.current = null;
    setPlannedMinutes(clamped);
    setRemainingMs(clamped * 60_000);
    setTimerState("idle");
    setHasUnsavedCompletion(false);
  };

  const handleStartOrResume = () => {
    if (timerState === "completed" || remainingMs <= 0) {
      const freshMs = plannedMinutes * 60_000;
      startedAtRef.current = new Date().toISOString();
      endTimeRef.current = Date.now() + freshMs;
      setRemainingMs(freshMs);
      setHasUnsavedCompletion(false);
      setTimerState("running");
      return;
    }

    if (timerState === "idle") {
      startedAtRef.current = new Date().toISOString();
    }
    endTimeRef.current = Date.now() + remainingMs;
    setTimerState("running");
  };

  const handlePause = () => {
    if (endTimeRef.current !== null) {
      const exactRemaining = Math.max(0, endTimeRef.current - Date.now());
      setRemainingMs(exactRemaining);
      endTimeRef.current = null;
    }
    setTimerState("paused");
  };

  const handleReset = () => {
    endTimeRef.current = null;
    startedAtRef.current = null;
    setRemainingMs(plannedMinutes * 60_000);
    setTimerState("idle");
    setHasUnsavedCompletion(false);
  };

  const handleCompleteNow = async () => {
    const currentRemaining =
      timerState === "running" && endTimeRef.current !== null
        ? Math.max(0, endTimeRef.current - Date.now())
        : remainingMs;

    endTimeRef.current = null;
    if (timerState === "running") {
      setRemainingMs(currentRemaining);
      setTimerState("paused");
    }

    const elapsedMs = Math.max(0, totalMs - currentRemaining);
    const elapsedMinutes = Math.min(
      plannedMinutes,
      Math.max(1, Math.round(elapsedMs / 60_000)),
    );

    const saved = await persistSession({
      completedMinutes: elapsedMinutes,
      status: "COMPLETED",
      playSound: false,
    });

    // Only reset timer if persistence succeeded so the user never loses a block on network failure
    if (saved) {
      startedAtRef.current = null;
      setRemainingMs(plannedMinutes * 60_000);
      setTimerState("idle");
      setHasUnsavedCompletion(false);
    }
  };

  const handleToggleTask = async (cardId: string, task: TaskDTO) => {
    const nextDone = !task.done;
    setTogglingTaskIds((prev) => new Set(prev).add(task.id));

    // Optimistic update
    setCards((prev) =>
      prev.map((card) =>
        card.id === cardId
          ? {
              ...card,
              tasks: card.tasks.map((item) =>
                item.id === task.id ? { ...item, done: nextDone } : item,
              ),
            }
          : card,
      ),
    );

    try {
      const updated = await apiRequest<TaskDTO>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ done: nextDone }),
      });

      setCards((prev) =>
        prev.map((card) =>
          card.id === cardId
            ? {
                ...card,
                tasks: card.tasks.map((item) =>
                  item.id === task.id ? updated : item,
                ),
              }
            : card,
        ),
      );
    } catch (error) {
      // Rollback optimistic update
      setCards((prev) =>
        prev.map((card) =>
          card.id === cardId
            ? {
                ...card,
                tasks: card.tasks.map((item) =>
                  item.id === task.id ? { ...item, done: task.done } : item,
                ),
              }
            : card,
        ),
      );

      toast({
        variant: "error",
        title: "Erro ao atualizar tarefa",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Tente novamente em alguns instantes.",
      });
    } finally {
      setTogglingTaskIds((prev) => {
        const next = new Set(prev);
        next.delete(task.id);
        return next;
      });
    }
  };

  const handleReloadHistory = async () => {
    setIsReloadingHistory(true);
    setHistoryError(null);
    try {
      const data = await apiRequest<FocusSessionsApiResponse>(
        "/api/focus/sessions?limit=30",
      );
      setSessions(data.sessions);
      setFocusStats(data.stats);
      setNow(new Date());
    } catch (error) {
      setHistoryError(
        error instanceof ApiClientError
          ? error.message
          : "Não foi possível carregar o histórico de sessões.",
      );
    } finally {
      setIsReloadingHistory(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    setDeletingSessionId(sessionId);
    try {
      await apiRequest<void>(`/api/focus/sessions/${sessionId}`, {
        method: "DELETE",
      });

      const refreshedAt = new Date();
      const nextSessions = sessions.filter((item) => item.id !== sessionId);
      setNow(refreshedAt);
      setSessions(nextSessions);
      setConfirmDeleteId(null);

      toast({
        variant: "success",
        title: "Sessão removida do histórico",
      });

      // Reconcile untruncated server-side stats; fallback to local calculation if refresh fails
      const synced = await refreshServerHistory();
      if (!synced) {
        setFocusStats(calculateFocusStats(nextSessions, refreshedAt));
      }
    } catch (error) {
      toast({
        variant: "error",
        title: "Não foi possível remover a sessão",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Tente novamente em alguns instantes.",
      });
    } finally {
      setDeletingSessionId(null);
    }
  };

  const selectedCardCompletedTasks = selectedCard
    ? selectedCard.tasks.filter((task) => task.done).length
    : 0;
  const selectedCardTotalTasks = selectedCard ? selectedCard.tasks.length : 0;
  const selectedCardProgressPct =
    selectedCardTotalTasks > 0
      ? Math.round((selectedCardCompletedTasks / selectedCardTotalTasks) * 100)
      : 0;

  const canCompleteManually =
    (timerState === "running" ||
      timerState === "paused" ||
      (timerState === "completed" && hasUnsavedCompletion)) &&
    !isSavingSession;

  return (
    <div className="flex flex-col gap-6 p-5 sm:p-7 min-h-full">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <h1 className="font-headline text-[26px] sm:text-[30px] font-bold leading-tight tracking-[-0.02em] text-on-surface">
              Foco
            </h1>
            <span className="text-xs font-medium text-primary bg-accent/15 border border-accent/25 px-3 py-1 rounded-full tabular-nums">
              Pomodoro • {plannedMinutes} min
            </span>
          </div>
          <p className="text-sm text-on-surface-variant">
            Execute blocos profundos de foco conectados às suas tarefas reais do
            Quadro.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] text-on-surface border border-white/[0.10] px-4 py-2 text-sm font-medium hover:bg-white/[0.14] transition-colors duration-150"
        >
          <span>Abrir Quadro</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {/* Summary Strip */}
      <section
        aria-label="Resumo de foco"
        data-reference-time={now.toISOString()}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <article className="rounded-2xl bg-surface-container border border-white/[0.10] p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-on-surface-variant">
              Blocos concluídos na semana
            </span>
            <Timer
              className="h-4 w-4 text-primary shrink-0"
              aria-hidden="true"
            />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[30px] font-bold leading-none text-on-surface tabular-nums tracking-tight">
              {focusStats.focusSessionsThisWeek}
            </p>
            <span className="text-xs font-medium text-primary tabular-nums">
              {formatDurationHuman(focusStats.focusMinutesThisWeek)} nos últimos
              7 dias
            </span>
          </div>
        </article>

        <article className="rounded-2xl bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-on-surface-variant">
              Tempo total focado
            </span>
            <Clock
              className="h-4 w-4 text-success shrink-0"
              aria-hidden="true"
            />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[30px] font-bold leading-none text-on-surface tabular-nums tracking-tight">
              {formatDurationHuman(focusStats.totalFocusMinutes)}
            </p>
            <span className="text-xs text-on-surface-variant tabular-nums">
              {focusStats.completedFocusSessions}{" "}
              {focusStats.completedFocusSessions === 1 ? "bloco" : "blocos"}
            </span>
          </div>
        </article>

        <article className="rounded-2xl bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-on-surface-variant">
              Sequência de dias
            </span>
            <Flame
              className={cn(
                "h-4 w-4 shrink-0",
                focusStats.currentStreakDays > 0
                  ? "text-warning"
                  : "text-outline",
              )}
              aria-hidden="true"
            />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[30px] font-bold leading-none text-on-surface tabular-nums tracking-tight">
              {focusStats.currentStreakDays}
            </p>
            <span
              className={cn(
                "text-xs font-medium tabular-nums",
                focusStats.currentStreakDays > 0
                  ? "text-warning"
                  : "text-outline",
              )}
            >
              {focusStats.currentStreakDays === 1
                ? "dia seguido"
                : "dias seguidos"}
            </span>
          </div>
        </article>
      </section>

      {/* Main Split: Pomodoro (7 cols) + Active Card & Checklist (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Pomodoro Card */}
        <section
          aria-label="Cronômetro Pomodoro"
          className="lg:col-span-7 rounded-2xl bg-surface-container border border-white/[0.10] p-6 flex flex-col items-center gap-6"
        >
          {/* macOS Segmented Control + Sound Toggle */}
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Modo do cronômetro"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white/[0.07] p-1 border border-outline-variant"
            >
              {MODE_OPTIONS.map((option) => {
                const isSelected = mode === option.mode;
                return (
                  <button
                    key={option.mode}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectMode(option.mode)}
                    className={cn(
                      "px-3 py-1.5 rounded-[9px] text-xs font-medium transition-all duration-150 cursor-pointer",
                      isSelected
                        ? "bg-white/[0.18] text-on-surface shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface",
                    )}
                  >
                    <span>{option.label}</span>
                    <span className="text-[11px] opacity-75 ml-1.5 tabular-nums">
                      {option.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-pressed={soundEnabled}
              aria-label={
                soundEnabled
                  ? "Desativar alerta sonoro ao finalizar"
                  : "Ativar alerta sonoro ao finalizar"
              }
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="rounded-full"
            >
              {soundEnabled ? (
                <Volume2
                  className="h-3.5 w-3.5 text-primary"
                  aria-hidden="true"
                />
              ) : (
                <VolumeX
                  className="h-3.5 w-3.5 text-outline"
                  aria-hidden="true"
                />
              )}
              <span>{soundEnabled ? "Som ativo" : "Sem som"}</span>
            </Button>
          </div>

          {/* Focus Timer Ring (Hero focal point) */}
          <FocusTimerRing
            mode={mode}
            remainingMs={remainingMs}
            totalMs={totalMs}
            timerState={timerState}
          />

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
            {timerState === "running" ? (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={handlePause}
                className="min-w-[136px] rounded-full"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pausar</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={handleStartOrResume}
                disabled={isSavingSession}
                className="min-w-[136px] rounded-full"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{timerState === "paused" ? "Retomar" : "Iniciar"}</span>
              </Button>
            )}

            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => void handleCompleteNow()}
              disabled={!canCompleteManually}
              className="rounded-full"
            >
              {isSavingSession ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2
                  className="h-4 w-4 text-success"
                  aria-hidden="true"
                />
              )}
              <span>
                {hasUnsavedCompletion ? "Tentar salvar bloco" : "Concluir bloco"}
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={handleReset}
              disabled={timerState === "idle" && remainingMs === totalMs}
              aria-label="Reiniciar cronômetro"
              className="rounded-full"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reiniciar</span>
            </Button>
          </div>

          {/* Quick Duration Presets + Optional Session Note */}
          <div className="w-full pt-4 border-t border-separator flex flex-col gap-3">
            {mode === "FOCUS" ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-on-surface-variant">
                  Duração rápida do foco:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {FOCUS_DURATION_PRESETS.map((mins) => {
                    const active = plannedMinutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        disabled={timerState === "running"}
                        onClick={() => handleSelectDuration(mins)}
                        className={cn(
                          "text-xs font-medium px-3 py-1 rounded-full border transition-all tabular-nums cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                          active
                            ? "text-primary bg-accent/18 border-accent/35"
                            : "text-on-surface-variant bg-white/[0.05] border-outline-variant hover:bg-white/[0.10] hover:text-on-surface",
                        )}
                      >
                        {mins}m
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-on-surface-variant">
                Nota do bloco (opcional)
              </span>
              <Input
                type="text"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Ex.: Finalizar exercícios de deque e revisar complexidade…"
                maxLength={500}
              />
            </label>
          </div>
        </section>

        {/* Active Card + Real Checklist */}
        <section
          aria-label="Cartão em foco e checklist"
          className="lg:col-span-5 rounded-2xl bg-surface-container-low border border-outline-variant p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="font-title text-[15px] font-semibold text-on-surface">
                Cartão em foco
              </h2>
            </div>
            {selectedCard ? (
              <Link
                href={`/?cardId=${encodeURIComponent(selectedCard.id)}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <span>Ver no Quadro</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-on-surface-variant">
              Vincular sessão a um cartão
            </span>
            <Select
              value={selectedCardId}
              onChange={(event) => setSelectedCardId(event.target.value)}
              aria-label="Selecionar cartão em foco"
            >
              <option value="">Sessão livre (sem cartão vinculado)</option>
              {inProgressCards.length > 0 ? (
                <optgroup label="Em execução">
                  {inProgressCards.map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.title}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              {otherCards.length > 0 ? (
                <optgroup label="Outros cartões">
                  {otherCards.map((card) => (
                    <option key={card.id} value={card.id}>
                      [{CARD_STATUS_LABELS[card.status]}] {card.title}
                    </option>
                  ))}
                </optgroup>
              ) : null}
            </Select>
          </label>

          {cards.length === 0 ? (
            <EmptyState
              compact
              title="Nenhum cartão no Quadro"
              description="Você pode rodar o Pomodoro livremente ou criar um cartão no Quadro para acompanhar seu checklist aqui."
              action={
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent-fill text-white px-4 py-2 text-xs font-semibold hover:bg-accent transition-colors"
                >
                  <span>Capturar primeira ideia</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
          ) : selectedCard ? (
            <div className="flex flex-col gap-4">
              {/* Card Metadata */}
              <div className="rounded-xl bg-surface-container-lowest/90 border border-outline-variant p-4 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white/[0.07] border border-outline-variant text-on-surface-variant">
                    {CARD_STATUS_LABELS[selectedCard.status]}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-medium px-2.5 py-0.5 rounded-full",
                      CARD_PRIORITY_META[selectedCard.priority].badgeClassName,
                    )}
                  >
                    Prioridade {CARD_PRIORITY_META[selectedCard.priority].label}
                  </span>
                  {selectedCard.category ? (
                    <span
                      className="text-[11px] font-medium px-2.5 py-0.5 rounded-full"
                      style={{
                        color: selectedCard.category.color,
                        backgroundColor: hexToRgba(
                          selectedCard.category.color,
                          0.14,
                        ),
                      }}
                    >
                      {selectedCard.category.name}
                    </span>
                  ) : null}
                </div>

                <h3 className="font-title text-sm font-semibold text-on-surface leading-snug">
                  {selectedCard.title}
                </h3>

                {selectedCard.description ? (
                  <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-2">
                    {selectedCard.description}
                  </p>
                ) : null}

                {/* Task Progress Bar */}
                {selectedCardTotalTasks > 0 ? (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs text-on-surface-variant tabular-nums">
                      <span>Checklist do cartão</span>
                      <span className="font-medium">
                        {selectedCardCompletedTasks}/{selectedCardTotalTasks} (
                        {selectedCardProgressPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full bg-success origin-left transition-transform duration-200 ease-out"
                        style={{
                          transform: `scaleX(${selectedCardProgressPct / 100})`,
                        }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Interactive Checklist */}
              {selectedCard.tasks.length === 0 ? (
                <div className="rounded-xl bg-surface-container-lowest/90 border border-outline-variant p-4 text-center flex flex-col gap-2">
                  <p className="text-xs text-on-surface-variant">
                    Este cartão ainda não possui passos no checklist.
                  </p>
                  <Link
                    href={`/?cardId=${encodeURIComponent(selectedCard.id)}`}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Adicionar passos no Quadro →
                  </Link>
                </div>
              ) : (
                <ul
                  aria-label="Checklist de tarefas do cartão em foco"
                  className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto pr-1"
                >
                  {selectedCard.tasks.map((task) => {
                    const isUpdating = togglingTaskIds.has(task.id);
                    return (
                      <li key={task.id}>
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleTask(selectedCard.id, task)
                          }
                          disabled={isUpdating}
                          aria-pressed={task.done}
                          className={cn(
                            "w-full rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 text-left transition-all duration-150 cursor-pointer disabled:opacity-60",
                            task.done
                              ? "bg-surface-container-lowest/50 border-outline-variant text-outline"
                              : "bg-surface-container-lowest/90 border-outline-variant text-on-surface hover:border-white/[0.16]",
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                              task.done
                                ? "bg-success border-success text-on-success"
                                : "border-white/25 bg-white/[0.05]",
                            )}
                            aria-hidden="true"
                          >
                            {task.done ? (
                              <Check className="h-3 w-3 stroke-[3]" />
                            ) : null}
                          </span>
                          <span
                            className={cn(
                              "text-xs sm:text-sm leading-snug flex-1 min-w-0",
                              task.done ? "line-through text-outline" : "",
                            )}
                          >
                            {task.title}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-surface-container-lowest/90 border border-outline-variant p-4 flex flex-col gap-1.5">
              <p className="text-sm font-medium text-on-surface">
                Modo sessão livre
              </p>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                O tempo focado continua sendo salvo normalmente no seu
                histórico. Se quiser marcar tarefas durante o bloco, selecione um
                cartão acima.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Recent Focus Sessions History */}
      <section
        aria-label="Histórico de sessões de foco"
        className="rounded-2xl bg-surface-container-low border border-outline-variant p-5 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="font-title text-[15px] font-semibold text-on-surface">
              Sessões recentes
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-on-surface-variant bg-white/[0.06] border border-outline-variant px-2.5 py-0.5 rounded-full tabular-nums">
              {sessions.length}{" "}
              {sessions.length === 1 ? "registro" : "registros"}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleReloadHistory()}
              disabled={isReloadingHistory}
              aria-label="Atualizar histórico de sessões"
              className="rounded-full"
            >
              {isReloadingHistory ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Atualizar</span>
            </Button>
          </div>
        </div>

        {historyError ? (
          <ErrorState
            message={historyError}
            onRetry={() => void handleReloadHistory()}
          />
        ) : null}

        {sessions.length === 0 ? (
          <EmptyState
            compact
            title="Nenhum bloco registrado ainda"
            description="Inicie seu primeiro Pomodoro de 30 minutos acima. Cada sessão concluída aparece aqui e atualiza o seu Painel."
          />
        ) : (
          <div className="flex flex-col gap-2">
            {sessions.map((session) => {
              const modeMeta = MODE_BADGE_META[session.mode];
              const isConfirming = confirmDeleteId === session.id;
              const isDeleting = deletingSessionId === session.id;

              return (
                <div
                  key={session.id}
                  className="rounded-xl bg-surface-container-lowest/90 border border-outline-variant px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "text-[11px] font-medium px-2.5 py-0.5 rounded-full",
                          modeMeta.className,
                        )}
                      >
                        {modeMeta.label}
                      </span>
                      <span className="text-xs font-semibold text-on-surface tabular-nums">
                        {session.completedMinutes} min
                      </span>
                      {session.status === "CANCELLED" ? (
                        <span className="text-[11px] text-outline px-2 py-0.5 rounded-full bg-white/[0.06] border border-outline-variant">
                          Cancelado
                        </span>
                      ) : null}
                      {session.card ? (
                        <Link
                          href={`/?cardId=${encodeURIComponent(session.card.id)}`}
                          className="text-xs font-medium text-on-surface hover:text-primary transition-colors truncate max-w-xs sm:max-w-md"
                        >
                          {session.card.title}
                        </Link>
                      ) : (
                        <span className="text-xs text-outline">
                          Sessão livre
                        </span>
                      )}
                    </div>

                    {session.notes ? (
                      <p className="text-xs text-on-surface-variant truncate">
                        {session.notes}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-xs text-outline tabular-nums">
                      {formatSessionTimestampBr(session.startedAt)}
                    </span>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          onClick={() => void handleDeleteSession(session.id)}
                          disabled={isDeleting}
                        >
                          {isDeleting ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : null}
                          Confirmar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isDeleting}
                        >
                          Cancelar
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setConfirmDeleteId(session.id)}
                        aria-label={`Excluir sessão de ${session.completedMinutes} minutos`}
                        className="text-outline hover:text-danger hover:bg-danger/12"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
