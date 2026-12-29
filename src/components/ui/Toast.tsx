"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (options: Omit<ToastItem, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const variantStyle: Record<
  ToastVariant,
  { accentBorder: string; iconClass: string; Icon: typeof Info }
> = {
  success: {
    accentBorder: "border-success/35",
    iconClass: "text-success",
    Icon: CheckCircle2,
  },
  error: {
    accentBorder: "border-danger/40",
    iconClass: "text-danger",
    Icon: XCircle,
  },
  warning: {
    accentBorder: "border-warning/35",
    iconClass: "text-warning",
    Icon: AlertTriangle,
  },
  info: {
    accentBorder: "border-accent/35",
    iconClass: "text-primary",
    Icon: Info,
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const prefersReducedMotion = useReducedMotion();

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (options: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setItems((prev) => [...prev.slice(-3), { ...options, id }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4500);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        <AnimatePresence>
          {items.map((item) => {
            const { accentBorder, iconClass, Icon } = variantStyle[item.variant];
            return (
              <motion.div
                key={item.id}
                role="status"
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: 14, scale: 0.96 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 10, scale: 0.96 }
                }
                transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                className={cn(
                  "pointer-events-auto liquid-glass-toast rounded-2xl px-4 py-3.5 flex items-start gap-3",
                  accentBorder,
                )}
              >
                <Icon
                  className={cn("h-4 w-4 mt-0.5 shrink-0", iconClass)}
                  aria-hidden="true"
                />
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <p className="text-sm font-semibold text-on-surface leading-snug">
                    {item.title}
                  </p>
                  {item.description ? (
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {item.description}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Fechar notificação"
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/[0.06] text-outline hover:bg-white/[0.14] hover:text-on-surface transition-colors cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast deve ser usado dentro de ToastProvider");
  }
  return ctx;
}
