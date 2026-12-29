import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFoundPage() {
  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto mt-8">
      <EmptyState
        title="Rota não encontrada"
        description="Esta seção não existe no JARVIS. Volte para o Quadro principal para continuar organizando suas ideias."
        imageAlt="Núcleo JARVIS indicando rota não encontrada"
        action={
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-sm bg-primary-container text-on-primary-container px-4 py-2 text-sm font-medium hover:bg-primary hover:text-on-primary transition-colors duration-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Voltar ao Quadro</span>
          </Link>
        }
      />
    </div>
  );
}
