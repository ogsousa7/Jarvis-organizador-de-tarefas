"use client";

import { useState, type FormEvent } from "react";
import { Flag, Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { GOAL_STATUS_META } from "@/lib/constants";
import { formatDateInputValue } from "@/lib/utils";
import type { GoalDTO, GoalStatus } from "@/types/domain";

export interface GoalFormModalProps {
  open: boolean;
  goal: GoalDTO | null;
  onClose: () => void;
  onSaved: (goal: GoalDTO, isNew: boolean) => void;
  onDeleted: (goalId: string) => void;
}

export function GoalFormModal({
  open,
  goal,
  onClose,
  onSaved,
  onDeleted,
}: GoalFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      ariaLabelledBy={open ? "goal-modal-title" : undefined}
      ariaLabel={!open ? "Formulário de objetivo" : undefined}
      maxWidthClassName="max-w-xl"
    >
      {open ? (
        <GoalFormContent
          key={goal ? goal.id : "new-goal"}
          goal={goal}
          onClose={onClose}
          onSaved={onSaved}
          onDeleted={onDeleted}
        />
      ) : null}
    </Modal>
  );
}

interface GoalFormContentProps {
  goal: GoalDTO | null;
  onClose: () => void;
  onSaved: (goal: GoalDTO, isNew: boolean) => void;
  onDeleted: (goalId: string) => void;
}

function GoalFormContent({
  goal,
  onClose,
  onSaved,
  onDeleted,
}: GoalFormContentProps) {
  const { toast } = useToast();
  const isEditing = Boolean(goal);

  const [title, setTitle] = useState(goal?.title ?? "");
  const [description, setDescription] = useState(goal?.description ?? "");
  const [targetDate, setTargetDate] = useState(
    formatDateInputValue(goal?.targetDate),
  );
  const [status, setStatus] = useState<GoalStatus>(goal?.status ?? "ACTIVE");
  const [isSaving, setIsSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      toast({
        variant: "warning",
        title: "Informe um título para o objetivo",
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        title: cleanTitle,
        description: description.trim().length > 0 ? description.trim() : null,
        targetDate: targetDate.trim().length > 0 ? targetDate.trim() : null,
        status,
      };

      if (goal) {
        const updated = await apiRequest<GoalDTO>(`/api/goals/${goal.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        onSaved(updated, false);
        toast({
          variant: "success",
          title: "Objetivo atualizado",
        });
      } else {
        const created = await apiRequest<GoalDTO>("/api/goals", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        onSaved(created, true);
        toast({
          variant: "success",
          title: "Objetivo criado",
          description: `"${created.title}" já pode ser vinculado aos seus cartões.`,
        });
      }
      onClose();
    } catch (error) {
      toast({
        variant: "error",
        title: isEditing
          ? "Erro ao atualizar objetivo"
          : "Erro ao criar objetivo",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Tente novamente em alguns instantes.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!goal) {
      return;
    }
    setIsDeleting(true);
    try {
      await apiRequest<void>(`/api/goals/${goal.id}`, {
        method: "DELETE",
      });
      onDeleted(goal.id);
      toast({
        variant: "success",
        title: "Objetivo excluído",
        description: "Os cartões vinculados continuam salvos no quadro.",
      });
      onClose();
    } catch (error) {
      toast({
        variant: "error",
        title: "Erro ao excluir objetivo",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Tente novamente em alguns instantes.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
        <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-separator bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <Flag className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2
              id="goal-modal-title"
              className="font-headline text-lg font-semibold tracking-[-0.015em] text-on-surface"
            >
              {isEditing ? "Editar objetivo" : "Novo objetivo"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de objetivo"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.08] text-on-surface-variant hover:bg-white/[0.15] hover:text-on-surface transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="p-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant">
              Título do objetivo
            </span>
            <Input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ex.: Postar 30 vídeos em 60 dias"
              maxLength={120}
              required
              autoFocus
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant">
              Descrição
            </span>
            <Textarea
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Qual resultado concreto define que este objetivo foi alcançado?"
              maxLength={1000}
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface-variant">
                Prazo (opcional)
              </span>
              <Input
                type="date"
                value={targetDate}
                onChange={(event) => setTargetDate(event.target.value)}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface-variant">
                Status
              </span>
              <Select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as GoalStatus)
                }
              >
                {(Object.keys(GOAL_STATUS_META) as GoalStatus[]).map((key) => (
                  <option key={key} value={key}>
                    {GOAL_STATUS_META[key].label}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-t border-separator bg-white/[0.02]">
          <div>
            {goal ? (
              confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-danger font-medium">
                    Confirmar exclusão?
                  </span>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => void handleDelete()}
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : null}
                    Excluir
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={isDeleting}
                  >
                    Manter
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmingDelete(true)}
                  className="text-danger hover:bg-danger/10 hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Excluir</span>
                </Button>
              )
            ) : null}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{isEditing ? "Salvar alterações" : "Criar objetivo"}</span>
            </Button>
          </div>
        </footer>
      </form>
  );
}
