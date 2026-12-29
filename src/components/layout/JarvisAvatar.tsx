"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface JarvisAvatarProps {
  size: 28 | 32 | 36 | 40;
  active?: boolean;
  className?: string;
}

const sizeClasses: Record<JarvisAvatarProps["size"], string> = {
  28: "w-7 h-7",
  32: "w-8 h-8",
  36: "w-9 h-9",
  40: "w-10 h-10",
};

export function JarvisAvatar({
  size,
  active = false,
  className,
}: JarvisAvatarProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center rounded-full shrink-0",
        sizeClasses[size],
        className,
      )}
    >
      {active ? (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-full border border-primary/70"
          animate={
            prefersReducedMotion
              ? { opacity: 0.85 }
              : {
                  scale: [1, 1.16, 1],
                  opacity: [0.85, 0.2, 0.85],
                }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  duration: 1.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
          }
        />
      ) : null}

      <div
        className={cn(
          "relative w-full h-full rounded-full overflow-hidden bg-surface-container-lowest border transition-colors duration-100",
          active
            ? "border-primary ring-2 ring-primary/35"
            : "border-primary/40",
        )}
      >
        <Image
          src="/images/jarvis-avatar-face.jpg"
          alt="Avatar holográfico do JARVIS"
          width={1024}
          height={1024}
          sizes={`${size}px`}
          className="h-full w-full object-cover object-center scale-105"
        />
      </div>
    </div>
  );
}
