"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  CornerDownLeft,
  Layers,
  Loader2,
  Mic,
  MicOff,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { JarvisAvatar } from "@/components/layout/JarvisAvatar";
import { VoiceWaveform } from "@/components/board/VoiceWaveform";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { CARD_PRIORITY_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CardPriority, CategoryDTO } from "@/types/domain";

interface SpeechRecognitionResultAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionResultAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export interface QuickCapturePayload {
  title: string;
  categoryId: string | null;
  priority: CardPriority;
}

export interface OrganizeWithAiPayload {
  rawText: string;
  categoryId?: string | null;
  priority?: CardPriority;
}

export interface QuickCaptureBarProps {
  categories: CategoryDTO[];
  onCreateCard: (payload: QuickCapturePayload) => Promise<boolean>;
  onOrganizeWithAi: (payload: OrganizeWithAiPayload) => Promise<boolean>;
  onOpenBrainDump: () => void;
}

export function QuickCaptureBar({
  categories,
  onCreateCard,
  onOrganizeWithAi,
  onOpenBrainDump,
}: QuickCaptureBarProps) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [priority, setPriority] = useState<CardPriority>("MEDIUM");
  const [priorityCustomized, setPriorityCustomized] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOrganizing, setIsOrganizing] = useState(false);

  const isBusy = isSubmitting || isOrganizing;

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      const active = recognitionRef.current;
      if (active) {
        active.onstart = null;
        active.onresult = null;
        active.onerror = null;
        active.onend = null;
        active.abort();
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    setInterimText("");
  }, []);

  const toggleVoiceCapture = useCallback(() => {
    if (isListening) {
      stopListening();
      return;
    }

    const speechWindow = window as unknown as WindowWithSpeech;
    const SpeechRecognitionCtor =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      toast({
        variant: "warning",
        title: "Captura por voz indisponível neste navegador",
        description:
          "Use o Chrome ou Edge para ditar ideias, ou digite diretamente na barra de captura.",
      });
      inputRef.current?.focus();
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = "pt-BR";
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
        setInterimText("");
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalChunk = "";
        let interimChunk = "";

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcript = result?.[0]?.transcript ?? "";
          if (result?.isFinal) {
            finalChunk += transcript;
          } else {
            interimChunk += transcript;
          }
        }

        if (finalChunk.trim().length > 0) {
          setText((prev) =>
            prev.trim().length > 0
              ? `${prev.trim()} ${finalChunk.trim()}`
              : finalChunk.trim(),
          );
        }
        setInterimText(interimChunk.trim());
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        setInterimText("");
        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          toast({
            variant: "error",
            title: "Permissão do microfone negada",
            description:
              "Autorize o acesso ao microfone no navegador para capturar ideias por voz.",
          });
        } else if (event.error !== "aborted" && event.error !== "no-speech") {
          toast({
            variant: "error",
            title: "Não foi possível transcrever o áudio",
            description: "Tente falar novamente ou digite sua ideia no campo.",
          });
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimText("");
        recognitionRef.current = null;
        inputRef.current?.focus();
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      toast({
        variant: "error",
        title: "Erro ao iniciar o microfone",
        description: "Verifique se o microfone está conectado e tente novamente.",
      });
    }
  }, [isListening, stopListening, toast]);

  const submitCapture = useCallback(async () => {
    const cleanTitle = `${text} ${interimText}`.trim();
    if (!cleanTitle || isBusy) {
      inputRef.current?.focus();
      return;
    }

    if (cleanTitle.length > 160) {
      toast({
        variant: "warning",
        title: "Texto longo demais para captura simples",
        description:
          "Use o botão “Organizar com IA” para transformar textos longos em cartão estruturado automaticamente.",
      });
      return;
    }

    if (isListening) {
      stopListening();
    }

    setIsSubmitting(true);
    try {
      const saved = await onCreateCard({
        title: cleanTitle,
        categoryId: categoryId || null,
        priority,
      });
      if (saved) {
        setText("");
        setInterimText("");
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [
    categoryId,
    interimText,
    isBusy,
    isListening,
    onCreateCard,
    priority,
    stopListening,
    text,
    toast,
  ]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await submitCapture();
  };

  const handleOrganizeWithAi = useCallback(async () => {
    const rawText = `${text} ${interimText}`.trim();
    if (isBusy) {
      return;
    }

    if (rawText.length < 3) {
      toast({
        variant: "warning",
        title: "Escreva ou fale uma ideia antes",
        description:
          "Digite ou dite pelo menos 3 caracteres para o JARVIS classificar e estruturar o cartão.",
      });
      inputRef.current?.focus();
      return;
    }

    if (isListening) {
      stopListening();
    }

    setIsOrganizing(true);
    try {
      const organized = await onOrganizeWithAi({
        rawText,
        categoryId: categoryId || undefined,
        priority: priorityCustomized ? priority : undefined,
      });
      if (organized) {
        setText("");
        setInterimText("");
      }
    } finally {
      setIsOrganizing(false);
    }
  }, [
    categoryId,
    interimText,
    isBusy,
    isListening,
    onOrganizeWithAi,
    priority,
    priorityCustomized,
    stopListening,
    text,
    toast,
  ]);

  const displayValue = interimText
    ? `${text}${text ? " " : ""}${interimText}`
    : text;

  return (
    <section aria-label="Captura rápida" className="relative flex flex-col gap-2.5">
      <form
        onSubmit={handleSubmit}
        className={cn(
          "liquid-glass rounded-2xl p-3 sm:px-4 sm:py-3.5 flex flex-col lg:flex-row lg:items-center gap-3 transition-all duration-150 ease-out",
          isListening || isOrganizing
            ? "border-accent/70 ring-2 ring-accent/25"
            : "focus-within:border-accent/70 focus-within:ring-2 focus-within:ring-accent/20",
        )}
      >
        {/* Top Row (Mobile) / Left+Center (Desktop): JARVIS Avatar + Full-width Input */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <JarvisAvatar size={36} active={isListening || isOrganizing} />
            <div className="hidden sm:flex flex-col">
              <span className="text-xs font-semibold text-on-surface leading-tight">
                Captura rápida
              </span>
              <span className="text-[11px] text-on-surface-variant leading-tight mt-0.5">
                {isOrganizing ? "Organizando…" : "Voz ou texto"}
              </span>
            </div>
          </div>

          <div
            className="hidden sm:block h-7 w-px bg-separator shrink-0"
            aria-hidden="true"
          />

          <label className="flex-1 min-w-0 flex items-center">
            <span className="sr-only">Fale ou escreva uma ideia</span>
            <input
              ref={inputRef}
              type="text"
              value={displayValue}
              onChange={(event) => {
                setInterimText("");
                setText(event.target.value);
              }}
              maxLength={2000}
              placeholder="Fale ou escreva uma ideia, JARVIS organiza…"
              disabled={isBusy}
              className="w-full bg-transparent border-0 px-0.5 sm:px-1 py-1 text-[13px] sm:text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
            />
          </label>
        </div>

        {/* Bottom Row (Mobile) / Right (Desktop): Waveform + Controls */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 pt-2.5 lg:pt-0 border-t border-separator lg:border-t-0 shrink-0">
          {isListening ? (
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/[0.08] border border-cyan/35 shrink-0">
              <VoiceWaveform active />
              <span className="text-xs font-medium text-cyan">Ouvindo…</span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 w-full lg:w-auto lg:ml-auto">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowOptions((prev) => !prev)}
              disabled={isBusy}
              aria-label="Configurar categoria e prioridade da captura"
              aria-expanded={showOptions}
              className={cn(
                "rounded-full border",
                showOptions || categoryId || priorityCustomized
                  ? "border-accent/45 bg-accent/18 text-primary"
                  : "border-white/[0.12] bg-white/[0.05] text-on-surface-variant hover:bg-white/[0.10]",
              )}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </Button>

            <button
              type="button"
              onClick={toggleVoiceCapture}
              disabled={isBusy}
              aria-label={
                isListening ? "Parar gravação de voz" : "Gravar ideia por voz"
              }
              aria-pressed={isListening}
              className={cn(
                "inline-flex items-center justify-center w-9 h-9 rounded-full transition-all duration-150 ease-out active:scale-95 shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                isListening
                  ? "bg-danger text-white ring-4 ring-danger/25 hover:bg-danger/90"
                  : "bg-white/[0.08] text-on-surface border border-white/[0.12] hover:bg-white/[0.15]",
              )}
            >
              {isListening ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <Button
              type="submit"
              variant="secondary"
              size="md"
              disabled={isBusy || displayValue.trim().length === 0}
              aria-label="Capturar ideia agora"
              className="rounded-full px-4"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CornerDownLeft className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Capturar</span>
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => void handleOrganizeWithAi()}
              disabled={isBusy || displayValue.trim().length < 3}
              aria-busy={isOrganizing}
              className="rounded-full px-4"
            >
              {isOrganizing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isOrganizing ? "Organizando…" : "Organizar com IA"}</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={onOpenBrainDump}
              disabled={isBusy}
              aria-label="Abrir despejo de várias ideias"
              className="rounded-full px-3.5 border border-white/[0.12] bg-white/[0.05] text-on-surface-variant hover:text-on-surface hover:bg-white/[0.11]"
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Despejo</span>
            </Button>
          </div>
        </div>
      </form>

      {/* Discreet Pre-capture Category & Priority Options */}
      {showOptions ? (
        <div className="liquid-glass rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-on-surface-variant">
            Padrões da captura:
          </span>

          <label className="flex items-center gap-2 text-xs text-on-surface-variant">
            <span>Categoria</span>
            <Select
              aria-label="Categoria inicial da captura"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className="w-44 py-1 text-xs rounded-lg"
            >
              <option value="">Automática / Sem categoria</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </label>

          <label className="flex items-center gap-2 text-xs text-on-surface-variant">
            <span>Prioridade</span>
            <Select
              aria-label="Prioridade inicial da captura"
              value={priority}
              onChange={(event) => {
                setPriority(event.target.value as CardPriority);
                setPriorityCustomized(true);
              }}
              className="w-32 py-1 text-xs rounded-lg"
            >
              {(Object.keys(CARD_PRIORITY_META) as CardPriority[]).map((key) => (
                <option key={key} value={key}>
                  {CARD_PRIORITY_META[key].label}
                </option>
              ))}
            </Select>
          </label>

          <button
            type="button"
            onClick={() => {
              setCategoryId("");
              setPriority("MEDIUM");
              setPriorityCustomized(false);
            }}
            className="ml-auto text-xs font-medium text-primary hover:underline transition-colors cursor-pointer"
          >
            Restaurar padrão
          </button>
        </div>
      ) : null}
    </section>
  );
}
