import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = "Não foi possível carregar os dados",
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-2xl bg-surface-container-low border border-danger/35 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-danger/12 border border-danger/25 flex items-center justify-center shrink-0">
          <AlertTriangle className="h-4 w-4 text-danger" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-semibold text-on-surface">{title}</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            {message}
          </p>
        </div>
      </div>

      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Tentar novamente
        </Button>
      ) : null}
    </div>
  );
}
