"use client";

import { useCallback, useState, type FormEvent } from "react";
import { Loader2, Palette, Plus, Tag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { CATEGORY_COLOR_PRESETS } from "@/lib/constants";
import { cn, hexToRgba } from "@/lib/utils";
import type { CategoryDTO } from "@/types/domain";

export interface CategoriesManagerProps {
  initialCategories: CategoryDTO[];
}

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

export function CategoriesManager({
  initialCategories,
}: CategoriesManagerProps) {
  const { toast } = useToast();
  const [categories, setCategories] =
    useState<CategoryDTO[]>(initialCategories);
  const [prevInitialCategories, setPrevInitialCategories] =
    useState(initialCategories);
  if (initialCategories !== prevInitialCategories) {
    setPrevInitialCategories(initialCategories);
    setCategories(initialCategories);
  }
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(CATEGORY_COLOR_PRESETS[0].hex);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const reloadCategories = useCallback(async () => {
    setSyncError(null);
    try {
      const fresh = await apiRequest<CategoryDTO[]>("/api/categories");
      setCategories(fresh);
    } catch (error) {
      setSyncError(
        error instanceof ApiClientError
          ? error.message
          : "Não foi possível carregar as categorias.",
      );
    }
  }, []);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanColor = color.trim();

    if (!cleanName) {
      toast({
        variant: "warning",
        title: "Informe o nome da categoria",
      });
      return;
    }

    if (!HEX_COLOR_REGEX.test(cleanColor)) {
      toast({
        variant: "warning",
        title: "Cor hexadecimal inválida",
        description: "Escolha uma cor da paleta ou informe um valor como #38BDF8.",
      });
      return;
    }

    setIsCreating(true);
    try {
      const created = await apiRequest<CategoryDTO>("/api/categories", {
        method: "POST",
        body: JSON.stringify({
          name: cleanName,
          color: cleanColor,
        }),
      });
      setCategories((prev) => [...prev, created]);
      setName("");
      toast({
        variant: "success",
        title: "Categoria criada",
        description: `"${created.name}" já está disponível no Quadro.`,
      });
    } catch (error) {
      toast({
        variant: "error",
        title: "Não foi possível criar a categoria",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Tente novamente em alguns instantes.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (category: CategoryDTO) => {
    setDeletingId(category.id);
    try {
      await apiRequest<void>(`/api/categories/${category.id}`, {
        method: "DELETE",
      });
      setCategories((prev) => prev.filter((item) => item.id !== category.id));
      setConfirmDeleteId(null);
      toast({
        variant: "success",
        title: "Categoria removida",
        description:
          "Os cartões que usavam esta categoria continuam salvos no Quadro.",
      });
    } catch (error) {
      toast({
        variant: "error",
        title: "Erro ao excluir categoria",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Tente novamente em alguns instantes.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 min-h-full">
      {/* Header */}
      <header className="flex flex-col gap-1">
        <h1 className="font-headline text-[26px] sm:text-[28px] font-bold leading-9 tracking-tight text-on-surface">
          Configurações
        </h1>
        <p className="text-sm text-on-surface-variant">
          Gerencie as categorias usadas para organizar ideias e cartões no
          Quadro.
        </p>
      </header>

      {syncError ? (
        <ErrorState
          message={syncError}
          onRetry={() => void reloadCategories()}
        />
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Create Category Form */}
        <section
          aria-label="Criar nova categoria"
          className="lg:col-span-5 rounded-md bg-surface-container border border-outline-variant p-5 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="font-title text-[15px] font-semibold text-on-surface">
              Nova categoria
            </h2>
          </div>

          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface-variant">
                Nome da categoria
              </span>
              <Input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: Automação, Engenharia de Dados…"
                maxLength={60}
                required
              />
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-on-surface-variant">
                Cor de identificação
              </span>

              <div className="flex flex-wrap gap-2">
                {CATEGORY_COLOR_PRESETS.map((preset) => {
                  const selected =
                    color.toLowerCase() === preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setColor(preset.hex)}
                      aria-label={`Escolher cor ${preset.label}`}
                      aria-pressed={selected}
                      className={cn(
                        "w-8 h-8 rounded-sm border flex items-center justify-center transition-transform cursor-pointer",
                        selected
                          ? "border-on-surface scale-105 ring-2 ring-primary/40"
                          : "border-outline-variant hover:scale-105",
                      )}
                      style={{ backgroundColor: preset.hex }}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="color"
                  value={HEX_COLOR_REGEX.test(color) ? color : "#38BDF8"}
                  onChange={(event) => setColor(event.target.value.toUpperCase())}
                  aria-label="Seletor de cor personalizada"
                  className="w-10 h-9 rounded-sm bg-surface-container-lowest border border-outline-variant p-1 cursor-pointer"
                />
                <Input
                  type="text"
                  value={color}
                  onChange={(event) => setColor(event.target.value)}
                  aria-label="Código hexadecimal da cor"
                  placeholder="#38BDF8"
                  maxLength={7}
                  className="font-mono text-xs uppercase"
                />
              </div>
            </div>

            {/* Live Preview Chip */}
            <div className="rounded-sm bg-surface-container-lowest border border-outline-variant px-3 py-2.5 flex items-center justify-between">
              <span className="text-xs text-outline">Prévia no cartão:</span>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm text-xs font-medium"
                style={{
                  color: HEX_COLOR_REGEX.test(color) ? color : "#8ED5FF",
                  backgroundColor: hexToRgba(color, 0.14),
                  border: `1px solid ${hexToRgba(color, 0.35)}`,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: HEX_COLOR_REGEX.test(color)
                      ? color
                      : "#8ED5FF",
                  }}
                  aria-hidden="true"
                />
                <span>{name.trim() || "Nova categoria"}</span>
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isCreating}
              className="w-full"
            >
              {isCreating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Criar categoria</span>
            </Button>
          </form>
        </section>

        {/* Right: Categories List */}
        <section
          aria-label="Categorias cadastradas"
          className="lg:col-span-7 rounded-md bg-surface-container-low border border-outline-variant p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="font-title text-[15px] font-semibold text-on-surface">
                Categorias ativas
              </h2>
            </div>
            <span className="font-mono text-xs text-on-surface-variant bg-surface-container border border-outline-variant px-2 py-0.5 rounded-sm tabular-nums">
              {categories.length}{" "}
              {categories.length === 1 ? "categoria" : "categorias"}
            </span>
          </div>

          {categories.length === 0 ? (
            <EmptyState
              compact
              title="Nenhuma categoria cadastrada"
              description="Crie sua primeira categoria no formulário ao lado para classificar os cartões do Quadro."
            />
          ) : (
            <div className="flex flex-col gap-2">
              {categories.map((category) => {
                const cardsCount = category._count?.cards ?? 0;
                const isConfirming = confirmDeleteId === category.id;
                const isBusy = deletingId === category.id;

                return (
                  <div
                    key={category.id}
                    className="rounded-sm bg-surface-container-lowest border border-outline-variant px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-outline-variant"
                        style={{ backgroundColor: category.color }}
                        aria-hidden="true"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-medium text-on-surface truncate">
                          {category.name}
                        </span>
                        <span className="font-mono text-[11px] text-outline truncate">
                          /{category.slug} • {category.color}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-mono text-xs text-on-surface-variant bg-surface-container-low border border-outline-variant px-2 py-0.5 rounded-sm tabular-nums">
                        {cardsCount} {cardsCount === 1 ? "cartão" : "cartões"}
                      </span>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => void handleDelete(category)}
                            disabled={isBusy}
                          >
                            {isBusy ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : null}
                            Confirmar
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isBusy}
                          >
                            Cancelar
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setConfirmDeleteId(category.id)}
                          aria-label={`Excluir categoria ${category.name}`}
                          className="text-outline hover:text-danger hover:bg-danger/10"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
