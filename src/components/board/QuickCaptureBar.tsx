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
  Loader2,
  Mic,
  MicOff,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { JarvisCoreIcon } from "@/components/layout/JarvisCoreIcon";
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

export interface QuickCaptureBarProps {
  categories: CategoryDTO[];
  onCreateCard: (payload: QuickCapturePayload) => Promise<boolean>;
}

export function QuickCaptureBar({
  categories,
  onCreateCard,
}: QuickCaptureBarProps) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [priority, setPriority] = useState<CardPriority>("MEDIUM");
  const [showOptions, setShowOptions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAiNotice, setShowAiNotice] = useState(false);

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
    if (!cleanTitle || isSubmitting) {
      inputRef.current?.focus();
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
        setShowAiNotice(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [
    categoryId,
    interimText,
    isListening,
    isSubmitting,
    onCreateCard,
    priority,
    stopListening,
    text,
  ]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await submitCapture();
  };

  const handleOrganizeWithAi = () => {
    setShowAiNotice((prev) => !prev);
    toast({
      variant: "info",
      title: "Organização com IA chega na Fase 4",
      description:
        "A integração com a Gemini API vai classificar categoria, tags e passos automaticamente. Por enquanto, pressione Enter para capturar agora.",
    });
  };

  const displayValue = interimText
    ? `${text}${text ? " " : ""}${interimText}`
    : text;

  return (
    <section aria-label="Captura rápida" className="relative flex flex-col gap-2">
      <form
        onSubmit={handleSubmit}
        className={cn(
          "rounded-lg bg-surface-container border p-3 sm:p-3.5 flex flex-col lg:flex-row lg:items-center gap-3 transition-colors duration-100 ease-out",
          isListening
            ? "border-primary ring-1 ring-primary/40"
            : "border-primary/45 focus-within:border-primary",
        )}
      >
        {/* Top Row (Mobile) / Left+Center (Desktop): Core Badge + Full-width Input */}
        <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <JarvisCoreIcon
              size={30}
              active={isListening}
              className="sm:w-[34px] sm:h-[34px]"
            />
            <div className="hidden sm:flex flex-col">
              <span className="font-mono text-xs font-medium text-primary leading-tight">
                Captura rápida
              </span>
              <span className="text-xs text-on-surface-variant leading-tight">
                Voz ou texto
              </span>
            </div>
          </div>

          <div
            className="hidden sm:block h-8 w-px bg-outline-variant shrink-0"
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
              maxLength={160}
              placeholder="Fale ou escreva uma ideia, JARVIS organiza…"
              disabled={isSubmitting}
              className="w-full bg-transparent border-0 px-0.5 py-1 text-[13px] sm:text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
            />
          </label>
        </div>

        {/* Bottom Row (Mobile) / Right (Desktop): Waveform + Controls */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 pt-2 lg:pt-0 border-t border-outline-variant/60 lg:border-t-0 shrink-0">
          {isListening ? (
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-sm bg-surface-container-lowest border border-primary/40 shrink-0">
              <VoiceWaveform active />
              <span className="font-mono text-xs text-primary">Ouvindo…</span>
            </div>
          ) : null}

          <div className="flex items-center gap-2 ml-auto shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowOptions((prev) => !prev)}
              aria-label="Configurar categoria e prioridade da captura"
              aria-expanded={showOptions}
              className={cn(
                "border",
                showOptions || categoryId || priority !== "MEDIUM"
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-outline-variant/60 text-on-surface-variant",
              )}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </Button>

            <button
              type="button"
              onClick={toggleVoiceCapture}
              aria-label={
                isListening ? "Parar gravação de voz" : "Gravar ideia por voz"
              }
              aria-pressed={isListening}
              className={cn(
                "inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors duration-100 ease-out shrink-0 cursor-pointer",
                isListening
                  ? "bg-primary-container text-on-primary-container ring-4 ring-primary/30 hover:bg-primary"
                  : "bg-surface-container-high text-on-surface-variant border border-outline-variant hover:border-primary/60 hover:text-primary",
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
              disabled={isSubmitting || displayValue.trim().length === 0}
              aria-label="Capturar ideia agora"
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
              onClick={handleOrganizeWithAi}
              aria-expanded={showAiNotice}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Organizar com IA</span>
            </Button>
          </div>
        </div>
      </form>

      {/* Discreet Pre-capture Category & Priority Options */}
      {showOptions ? (
        <div className="rounded-md bg-surface-container-low border border-outline-variant px-3.5 py-2.5 flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs text-on-surface-variant">
            Padrões da captura:
          </span>

          <label className="flex items-center gap-2 text-xs text-on-surface-variant">
            <span>Categoria</span>
            <Select
              aria-label="Categoria inicial da captura"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className="w-44 py-1 text-xs"
            >
              <option value="">Sem categoria</option>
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
              onChange={(event) =>
                setPriority(event.target.value as CardPriority)
              }
              className="w-32 py-1 text-xs"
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
            }}
            className="ml-auto text-xs text-outline hover:text-primary transition-colors cursor-pointer"
          >
            Restaurar padrão
          </button>
        </div>
      ) : null}

      {/* Tactical Notice Popover for Phase 4 Gemini AI */}
      {showAiNotice ? (
        <div
          role="region"
          aria-label="Aviso sobre organização com IA"
          className="rounded-md bg-surface-container-low border border-primary/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <Sparkles
              className="h-4 w-4 text-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <p className="text-xs font-medium text-on-surface">
                Organização inteligente via Gemini API entra na Fase 4
              </p>
              <p className="text-xs text-on-surface-variant">
                Você já pode salvar sua ideia agora no quadro e organizar
                categoria, tags e checklist manualmente.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {displayValue.trim().length > 0 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={submitCapture}
                disabled={isSubmitting}
              >
                Salvar ideia agora
              </Button>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowAiNotice(false)}
              aria-label="Fechar aviso de IA"
              className="h-7 w-7"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
