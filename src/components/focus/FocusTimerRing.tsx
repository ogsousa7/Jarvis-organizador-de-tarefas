"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { FocusMode } from "@/types/domain";

export type TimerRunState = "idle" | "running" | "paused" | "completed";

export interface FocusTimerRingProps {
  mode: FocusMode;
  remainingMs: number;
  totalMs: number;
  timerState: TimerRunState;
}

const MODE_VISUALS: Record<
  FocusMode,
  {
    label: string;
    strokeVar: string;
    accentTextClass: string;
  }
> = {
  FOCUS: {
    label: "Foco",
    strokeVar: "var(--apple-accent)",
    accentTextClass: "text-cyan",
  },
  SHORT_BREAK: {
    label: "Pausa curta",
    strokeVar: "var(--jarvis-success)",
    accentTextClass: "text-success",
  },
  LONG_BREAK: {
    label: "Pausa longa",
    strokeVar: "var(--jarvis-warning)",
    accentTextClass: "text-warning",
  },
};

const STATE_LABELS: Record<TimerRunState, string> = {
  idle: "Pronto para iniciar",
  running: "Em execução",
  paused: "Pausado",
  completed: "Bloco concluído",
};

const RADIUS = 114;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function FocusTimerRing({
  mode,
  remainingMs,
  totalMs,
  timerState,
}: FocusTimerRingProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeTotal = Math.max(1, totalMs);
  const progress = Math.max(
    0,
    Math.min(1, (safeTotal - remainingMs) / safeTotal),
  );
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);
  const visuals = MODE_VISUALS[mode];
  const countdownText = formatCountdown(remainingMs);
  const progressPct = Math.round(progress * 100);

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <div
        className="relative w-60 h-60 sm:w-[276px] sm:h-[276px] flex items-center justify-center"
        role="timer"
        aria-label={`${visuals.label}: ${countdownText} restantes, ${STATE_LABELS[timerState]}`}
      >
        {/* Clean Apple Activity-inspired SVG progress ring */}
        <svg
          viewBox="0 0 264 264"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {/* Track circle */}
          <circle
            cx="132"
            cy="132"
            r={RADIUS}
            fill="none"
            stroke="rgba(255, 255, 255, 0.09)"
            strokeWidth="8"
          />

          {/* Progress arc */}
          <circle
            cx="132"
            cy="132"
            r={RADIUS}
            fill="none"
            stroke={visuals.strokeVar}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 132 132)"
            style={{
              transition: prefersReducedMotion
                ? "none"
                : "stroke-dashoffset 220ms linear, stroke 180ms ease-out",
            }}
          />
        </svg>

        {/* Minimalist JARVIS avatar core */}
        <motion.div
          animate={
            timerState === "running" && !prefersReducedMotion
              ? { scale: [1, 1.015, 1] }
              : { scale: 1 }
          }
          transition={
            timerState === "running" && !prefersReducedMotion
              ? { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
              : { duration: 0.2 }
          }
          className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-full overflow-hidden border border-white/15 bg-surface-container-lowest flex items-center justify-center shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
        >
          <Image
            src="/images/jarvis-avatar-face.jpg"
            alt="Avatar holográfico do JARVIS acompanhando o bloco de foco"
            width={1024}
            height={1024}
            sizes="208px"
            priority
            className={cn(
              "absolute inset-0 h-full w-full object-cover object-center scale-105 transition-opacity duration-300",
              timerState === "running" ? "opacity-50" : "opacity-30",
            )}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/55 to-black/75"
          />

          <div className="relative z-10 flex flex-col items-center justify-center text-center px-3 gap-1">
            <span
              className={cn(
                "text-xs font-medium tracking-tight",
                visuals.accentTextClass,
              )}
            >
              {visuals.label}
            </span>
            <span className="font-headline text-4xl sm:text-[46px] font-bold leading-none tracking-[-0.02em] text-on-surface tabular-nums">
              {countdownText}
            </span>
            <span className="text-xs text-on-surface-variant tabular-nums">
              {STATE_LABELS[timerState]}
              {timerState !== "idle" ? ` • ${progressPct}%` : ""}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
