import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Layers, Timer } from "lucide-react";

export const metadata: Metadata = {
  title: "Foco",
};

const UPCOMING_FEATURES = [
  {
    icon: Timer,
    title: "Blocos Pomodoro de 30 minutos",
    description:
      "Alinhado à sua rotina de estudo e criação, com pausas guiadas e registro automático.",
  },
  {
    icon: Layers,
    title: "Vinculado ao cartão em execução",
    description:
      "Escolha um cartão do Quadro para focar e marque tarefas do checklist sem sair do timer.",
  },
  {
    icon: CheckCircle2,
    title: "Telemetria no Painel",
    description:
      "Acompanhe quantos blocos de foco você concluiu na semana e a evolução da sua consistência.",
  },
];

export default function FocusPage() {
  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 min-h-full">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h1 className="font-headline text-[26px] sm:text-[28px] font-bold leading-9 tracking-tight text-on-surface">
              Foco
            </h1>
            <span className="font-mono text-xs text-primary bg-primary/10 border border-primary/30 px-2.5 py-0.5 rounded-sm">
              Prévia • Fase 5
            </span>
          </div>
          <p className="text-sm text-on-surface-variant">
            Modo de execução profunda com Pomodoro de 30 minutos integrado ao
            JARVIS.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-sm bg-primary-container text-on-primary-container px-4 py-2 text-sm font-medium hover:bg-primary hover:text-on-primary transition-colors duration-100"
        >
          <span>Voltar ao Quadro</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {/* Main Tactical HUD Preview */}
      <section className="rounded-lg bg-surface-container border border-primary/35 p-6 sm:p-8 flex flex-col lg:flex-row items-center gap-8">
        {/* Visual Core + 30:00 Dial */}
        <div className="relative flex flex-col items-center justify-center shrink-0">
          <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-full overflow-hidden border border-primary/45 bg-surface-container-lowest flex items-center justify-center">
            <Image
              src="/images/jarvis-avatar-face.jpg"
              alt="Rosto holográfico do JARVIS no núcleo do modo Foco Pomodoro de 30 minutos"
              width={1024}
              height={1024}
              sizes="240px"
              priority
              className="absolute inset-0 h-full w-full object-cover object-center opacity-50 scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-surface-container-lowest/60"
            />
            <div className="relative z-10 flex flex-col items-center gap-1 text-center">
              <span className="font-mono text-xs uppercase tracking-wider text-primary">
                Pomodoro
              </span>
              <span className="font-headline text-4xl sm:text-5xl font-bold text-on-surface tabular-nums">
                30:00
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant">
                Em preparação
              </span>
            </div>
          </div>
        </div>

        {/* Description + Upcoming Capabilities */}
        <div className="flex-1 flex flex-col gap-5 min-w-0">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-xs text-primary">
              MÓDULO DE EXECUÇÃO • FASE 5
            </span>
            <h2 className="font-headline text-xl sm:text-2xl font-semibold text-on-surface">
              Cronômetro de foco conectado às suas tarefas reais
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed max-w-prose">
              O módulo Foco entra na Fase 5 para transformar os cartões da
              coluna <strong className="text-on-surface">Em execução</strong> em
              blocos cronometrados de 30 minutos, mantendo o histórico de
              sessões no banco de dados.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {UPCOMING_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-md bg-surface-container-low border border-outline-variant p-3.5 flex flex-col gap-2"
                >
                  <Icon
                    className="h-4 w-4 text-primary shrink-0"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-on-surface">
                    {item.title}
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
