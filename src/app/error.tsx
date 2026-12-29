"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/ErrorState";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("[JARVIS UI Error]", error);
  }, [error]);

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto mt-8">
      <ErrorState
        title="Algo saiu do esperado"
        message="Ocorreu uma falha ao carregar esta tela do JARVIS. Tente novamente em instantes."
        onRetry={reset}
      />
    </div>
  );
}
