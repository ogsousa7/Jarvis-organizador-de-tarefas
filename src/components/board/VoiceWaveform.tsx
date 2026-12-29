"use client";

import { motion, useReducedMotion } from "framer-motion";

const BAR_HEIGHTS = [8, 14, 20, 11, 22, 16, 9, 18, 22, 13, 19, 11, 15, 9, 6];

export interface VoiceWaveformProps {
  active: boolean;
}

export function VoiceWaveform({ active }: VoiceWaveformProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <svg
      width="92"
      height="24"
      viewBox="0 0 92 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {BAR_HEIGHTS.map((height, index) => {
        const x = 2 + index * 6;
        const y = (24 - height) / 2;
        return (
          <motion.rect
            key={index}
            x={x}
            y={y}
            width="3"
            height={height}
            rx="1.5"
            fill={index % 3 === 0 ? "var(--jarvis-primary)" : "var(--jarvis-primary-container)"}
            style={{ originY: "50%" }}
            animate={
              active && !prefersReducedMotion
                ? {
                    scaleY: [0.35, 1, 0.5, 0.9, 0.35],
                    opacity: [0.55, 1, 0.7, 0.95, 0.55],
                  }
                : {
                    scaleY: active ? 0.75 : 0.2,
                    opacity: active ? 0.9 : 0.4,
                  }
            }
            transition={
              active && !prefersReducedMotion
                ? {
                    duration: 0.7 + (index % 4) * 0.14,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: index * 0.04,
                  }
                : { duration: 0.12 }
            }
          />
        );
      })}
    </svg>
  );
}
