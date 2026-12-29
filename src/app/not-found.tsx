import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFoundPage() {
  return (
    <div className="p-5 sm:p-7 max-w-2xl mx-auto mt-8">
      <EmptyState
        title="Página não encontrada"
        description="Esta seção não existe no JARVIS. Volte para o Quadro principal para continuar organizando suas ideias."
        imageAlt="Núcleo JARVIS indicando página não encontrada"
        action={
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-accent-fill text-white border border-white/[0.12] px-4 py-2 text-sm font-semibold hover:bg-accent transition-all duration-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Voltar ao Quadro</span>
          </Link>
        }
      />
    </div>
  );
}
