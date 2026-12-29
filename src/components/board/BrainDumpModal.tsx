"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Layers,
  ListChecks,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { JarvisAvatar } from "@/components/layout/JarvisAvatar";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { CARD_PRIORITY_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { AiInsightSource, CardDTO } from "@/types/domain";

interface BrainDumpApiResponse {
  cards: CardDTO[];
  source: AiInsightSource;
}

export interface BrainDumpModalProps {
  open: boolean;
  onClose: () => void;
  onCardsCreated: (cards: CardDTO[], source: AiInsightSource) => void;
  onSelectCard: (cardId: string) => void;
}

export function BrainDumpModal({
  open,
  onClose,
  onCardsCreated,
  onSelectCard,
}: BrainDumpModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      ariaLabelledBy="brain-dump-modal-title"
      maxWidthClassName="max-w-2xl"
    >
      {open ? (
        <BrainDumpForm
          onClose={onClose}
          onCardsCreated={onCardsCreated}
          onSelectCard={onSelectCard}
        />
      ) : null}
    </Modal>
  );
}

interface BrainDumpFormProps {
  onClose: () => void;
  onCardsCreated: (cards: CardDTO[], source: AiInsightSource) => void;
  onSelectCard: (cardId: string) => void;
}

function BrainDumpForm({
  onClose,
  onCardsCreated,
  onSelectCard,
}: BrainDumpFormProps) {
  const { toast } = useToast();
  const [rawText, setRawText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<BrainDumpApiResponse | null>(null);

  const trimmedLength = rawText.trim().length;
  const canSubmit = trimmedLength >= 10 && !isProcessing;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setIsProcessing(true);
    try {
      const response = await apiRequest<BrainDumpApiResponse>(
        "/api/ai/brain-dump",
        {
          method: "POST",
          body: JSON.stringify({ rawText: rawText.trim() }),
        },
      );

      setResult(response);
      onCardsCreated(response.cards, response.source);
    } catch (error) {
      toast({
        variant: "error",
        title: "Não foi possível processar o despejo",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Verifique o texto informado e tente novamente.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setRawText("");
    setResult(null);
  };

  return (
    <div className="flex flex-col min-h-0 flex-1">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-separator bg-white/[0.02] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <JarvisAvatar size={36} active={isProcessing} />
          <div className="flex flex-col min-w-0">
            <h2
              id="brain-dump-modal-title"
              className="font-headline text-lg sm:text-[20px] font-semibold leading-6 tracking-[-0.015em] text-on-surface"
            >
              Despejo de ideias
            </h2>
            <p className="text-xs text-on-surface-variant truncate">
              Cole várias ideias soltas — o JARVIS separa em até 6 cartões com
              categoria, tags e 3 passos.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isProcessing}
          aria-label="Fechar modal de despejo de ideias"
          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.08] text-on-surface-variant hover:bg-white/[0.15] hover:text-on-surface transition-colors cursor-pointer disabled:opacity-45 shrink-0"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      {/* Body */}
      {result ? (
        <div className="flex flex-col gap-4 p-5 sm:p-6 overflow-y-auto flex-1">
          <div className="rounded-2xl bg-surface-container-low border border-outline-variant p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="h-5 w-5 text-success shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-semibold text-on-surface tabular-nums">
                  {result.cards.length}{" "}
                  {result.cards.length === 1
                    ? "cartão criado no topo de Ideia"
                    : "cartões criados no topo de Ideia"}
                </p>
                <p className="text-xs text-on-surface-variant">
                  {result.source === "GEMINI"
                    ? "Estruturado via Gemini API com tags, passos e avaliação."
                    : "Estruturado no modo local. Adicione GEMINI_API_KEY no .env.local para usar a Gemini API."}
                </p>
              </div>
            </div>

            <span
              className={cn(
                "text-[11px] font-medium px-2.5 py-0.5 rounded-full border shrink-0 self-start sm:self-center",
                result.source === "GEMINI"
                  ? "text-cyan bg-cyan/12 border-cyan/25"
                  : "text-warning bg-warning/12 border-warning/25",
              )}
            >
              {result.source === "GEMINI" ? "Gemini API" : "Modo local"}
            </span>
          </div>

          <ul
            aria-label="Cartões criados no despejo"
            className="flex flex-col gap-2"
          >
            {result.cards.map((card) => {
              const priorityMeta = CARD_PRIORITY_META[card.priority];
              return (
                <li key={card.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectCard(card.id);
                    }}
                    className="w-full text-left rounded-xl bg-surface-container-low border border-outline-variant hover:border-white/[0.16] hover:bg-surface-container p-3.5 transition-all duration-150 ease-out flex items-start justify-between gap-3 cursor-pointer group"
                  >
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <span className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors break-words">
                        {card.title}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {card.category ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.06] text-on-surface-variant border border-outline-variant">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: card.category.color }}
                              aria-hidden="true"
                            />
                            {card.category.name}
                          </span>
                        ) : null}

                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[11px] font-medium",
                            priorityMeta.badgeClassName,
                          )}
                        >
                          {priorityMeta.label}
                        </span>

                        <span className="inline-flex items-center gap-1 text-[11px] text-outline tabular-nums">
                          <ListChecks
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          {card.tasks.length} passos
                        </span>
                      </div>
                    </div>

                    <ArrowUpRight
                      className="h-4 w-4 text-outline group-hover:text-primary shrink-0 mt-0.5 transition-colors"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <form
          id="brain-dump-form"
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-col gap-4 p-5 sm:p-6 overflow-y-auto flex-1"
        >
          <label className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-on-surface-variant">
                Suas ideias brutas (uma por linha, em tópicos ou texto corrido)
              </span>
              <span className="text-xs text-outline tabular-nums">
                {rawText.length}/6000
              </span>
            </div>

            <Textarea
              rows={7}
              value={rawText}
              onChange={(event) => setRawText(event.target.value)}
              maxLength={6000}
              disabled={isProcessing}
              autoFocus
              placeholder={
                "- Gravar vídeo curto mostrando como o JARVIS organiza minha rotina\n- Estudar deque, filas e tuplas em Python da Aula 002\n- Montar oferta low ticket de automação para o Independência Digital"
              }
              className="leading-relaxed"
            />
          </label>

          <div className="rounded-xl bg-white/[0.04] border border-outline-variant px-3.5 py-3 flex items-start gap-2.5">
            <Layers
              className="h-4 w-4 text-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Dica: separe ideias com quebras de linha, hífens ou conectores
              como <span className="font-medium text-on-surface">também</span> e{" "}
              <span className="font-medium text-on-surface">outra ideia</span>.
              Cada cartão já nasce com categoria, tags, checklist de 3 passos e
              avaliação inicial.
            </p>
          </div>
        </form>
      )}

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-separator bg-white/[0.02] shrink-0">
        {result ? (
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleReset}
            >
              Novo despejo
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={onClose}
            >
              Ver no quadro
            </Button>
          </>
        ) : (
          <>
            <span className="font-mono text-xs text-outline tabular-nums">
              {trimmedLength < 10
                ? `Mínimo de 10 caracteres (${trimmedLength}/10)`
                : "Pronto para processar (1 a 6 cartões)"}
            </span>
            <div className="flex items-center gap-2.5 ml-auto">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={onClose}
                disabled={isProcessing}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="brain-dump-form"
                variant="primary"
                size="md"
                disabled={!canSubmit}
              >
                {isProcessing ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isProcessing
                    ? "Processando ideias…"
                    : "Processar com JARVIS"}
                </span>
              </Button>
            </div>
          </>
        )}
      </footer>
    </div>
  );
}
