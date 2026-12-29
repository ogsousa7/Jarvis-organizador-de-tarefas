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
    ringBorderClass: string;
  }
> = {
  FOCUS: {
    label: "Pomodoro • Foco",
    strokeVar: "var(--jarvis-primary-container)",
    accentTextClass: "text-primary",
    ringBorderClass: "border-primary/40",
  },
  SHORT_BREAK: {
    label: "Pausa curta",
    strokeVar: "var(--jarvis-success)",
    accentTextClass: "text-success",
    ringBorderClass: "border-success/40",
  },
  LONG_BREAK: {
    label: "Pausa longa",
    strokeVar: "var(--jarvis-warning)",
    accentTextClass: "text-warning",
    ringBorderClass: "border-warning/40",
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
const DIAL_TICKS = Array.from({ length: 36 }, (_, index) => index);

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
        {/* Outer precision SVG dial + progress arc */}
        <svg
          viewBox="0 0 264 264"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {/* Subtle HUD radial tick marks */}
          {DIAL_TICKS.map((tick) => {
            const angle = tick * 10;
            const isMajor = tick % 3 === 0;
            return (
              <line
                key={tick}
                x1="132"
                y1={isMajor ? "5" : "8"}
                x2="132"
                y2="13"
                stroke={
                  isMajor
                    ? "var(--jarvis-outline)"
                    : "var(--jarvis-outline-variant)"
                }
                strokeWidth={isMajor ? "1.5" : "1"}
                opacity={isMajor ? 0.55 : 0.35}
                transform={`rotate(${angle} 132 132)`}
              />
            );
          })}

          {/* Track circle */}
          <circle
            cx="132"
            cy="132"
            r={RADIUS}
            fill="none"
            stroke="var(--jarvis-surface-container-high)"
            strokeWidth="7"
          />

          {/* Progress arc */}
          <circle
            cx="132"
            cy="132"
            r={RADIUS}
            fill="none"
            stroke={visuals.strokeVar}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 132 132)"
            style={{
              transition: prefersReducedMotion
                ? "none"
                : "stroke-dashoffset 220ms linear, stroke 150ms ease-out",
            }}
          />
        </svg>

        {/* Holographic core with JARVIS avatar */}
        <motion.div
          animate={
            timerState === "running" && !prefersReducedMotion
              ? { scale: [1, 1.018, 1] }
              : { scale: 1 }
          }
          transition={
            timerState === "running" && !prefersReducedMotion
              ? { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
              : { duration: 0.2 }
          }
          className={cn(
            "relative w-44 h-44 sm:w-52 sm:h-52 rounded-full overflow-hidden border bg-surface-container-lowest flex items-center justify-center",
            visuals.ringBorderClass,
          )}
        >
          <Image
            src="/images/jarvis-avatar-face.jpg"
            alt="Núcleo holográfico do JARVIS acompanhando o bloco de foco"
            width={1024}
            height={1024}
            sizes="208px"
            priority
            className={cn(
              "absolute inset-0 h-full w-full object-cover object-center scale-105 transition-opacity duration-300",
              timerState === "running" ? "opacity-55" : "opacity-35",
            )}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-surface-container-lowest/65"
          />

          <div className="relative z-10 flex flex-col items-center justify-center text-center px-3 gap-1">
            <span
              className={cn(
                "font-mono text-[11px] uppercase tracking-widest",
                visuals.accentTextClass,
              )}
            >
              {visuals.label}
            </span>
            <span className="font-mono text-4xl sm:text-[46px] font-bold leading-none tracking-tight text-on-surface tabular-nums">
              {countdownText}
            </span>
            <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
              {STATE_LABELS[timerState]}
              {timerState !== "idle" ? ` • ${progressPct}%` : ""}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
