import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description: string;
  imageAlt?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  imageAlt = "Núcleo tático do JARVIS em modo de espera aguardando novas ideias",
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "rounded-md bg-surface-container-low border border-outline-variant flex flex-col items-center justify-center text-center",
        compact ? "p-6 gap-3" : "p-8 sm:p-10 gap-4",
        className,
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-full border border-primary/35 bg-surface-container-lowest shrink-0",
          compact ? "w-24 h-24" : "w-32 h-32",
        )}
      >
        <Image
          src="/images/jarvis-empty-core.jpg"
          alt={imageAlt}
          width={1024}
          height={1024}
          sizes={compact ? "96px" : "128px"}
          className="h-full w-full object-cover opacity-90"
        />
      </div>
      <div className="flex flex-col gap-1.5 max-w-md">
        <h3 className="font-headline text-lg font-semibold text-on-surface">
          {title}
        </h3>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
