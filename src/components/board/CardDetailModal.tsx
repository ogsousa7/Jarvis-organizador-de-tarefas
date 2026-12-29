"use client";

import { useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Check,
  FileEdit,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { CARD_PRIORITY_META, CARD_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type {
  CardDTO,
  CardPriority,
  CardStatus,
  CategoryDTO,
  GoalDTO,
  TaskDTO,
} from "@/types/domain";

export interface CardDetailModalProps {
  card: CardDTO | null;
  categories: CategoryDTO[];
  goals: GoalDTO[];
  onClose: () => void;
  onCardUpdated: (updated: CardDTO) => void;
  onCardTasksChanged: (
    cardId: string,
    updater: (prevTasks: TaskDTO[]) => TaskDTO[],
  ) => void;
  onCardDeleted: (cardId: string) => void;
}

export function CardDetailModal({
  card,
  categories,
  goals,
  onClose,
  onCardUpdated,
  onCardTasksChanged,
  onCardDeleted,
}: CardDetailModalProps) {
  return (
    <Modal
      open={Boolean(card)}
      onClose={onClose}
      ariaLabelledBy={card ? "modal-card-title" : undefined}
      ariaLabel={!card ? "Detalhes do cartão" : undefined}
      maxWidthClassName="max-w-5xl"
    >
      {card ? (
        <CardDetailForm
          key={card.id}
          card={card}
          categories={categories}
          goals={goals}
          onClose={onClose}
          onCardUpdated={onCardUpdated}
          onCardTasksChanged={onCardTasksChanged}
          onCardDeleted={onCardDeleted}
        />
      ) : null}
    </Modal>
  );
}

interface CardDetailFormProps {
  card: CardDTO;
  categories: CategoryDTO[];
  goals: GoalDTO[];
  onClose: () => void;
  onCardUpdated: (updated: CardDTO) => void;
  onCardTasksChanged: (
    cardId: string,
    updater: (prevTasks: TaskDTO[]) => TaskDTO[],
  ) => void;
  onCardDeleted: (cardId: string) => void;
}

function CardDetailForm({
  card,
  categories,
  goals,
  onClose,
  onCardUpdated,
  onCardTasksChanged,
  onCardDeleted,
}: CardDetailFormProps) {
  const { toast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [categoryId, setCategoryId] = useState<string>(card.categoryId ?? "");
  const [status, setStatus] = useState<CardStatus>(card.status);
  const [priority, setPriority] = useState<CardPriority>(card.priority);
  const [goalId, setGoalId] = useState<string>(card.goalId ?? "");
  const [tags, setTags] = useState<string[]>(() =>
    card.tags.map((tag) => tag.name),
  );
  const [newTag, setNewTag] = useState("");
  const [showTagInput, setShowTagInput] = useState(false);

  const [tasks, setTasks] = useState<TaskDTO[]>(card.tasks);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [busyTaskIds, setBusyTaskIds] = useState<Set<string>>(new Set());

  const [isSaving, setIsSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((task) => task.done).length;
  const progressPct =
    totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const applyTasksUpdate = (updater: (prev: TaskDTO[]) => TaskDTO[]) => {
    setTasks((prev) => updater(prev));
    onCardTasksChanged(card.id, updater);
  };

  const handleAddTag = () => {
    const clean = newTag.replace(/^#/, "").trim().toLowerCase();
    if (!clean) {
      setShowTagInput(false);
      return;
    }
    if (clean.length > 40) {
      toast({
        variant: "warning",
        title: "Tag muito longa",
        description: "Cada tag deve ter no máximo 40 caracteres.",
      });
      return;
    }
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setNewTag("");
    setShowTagInput(false);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((item) => item !== tagToRemove));
  };

  const handleSaveCard = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving || isDeleting) {
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast({
        variant: "warning",
        title: "Informe um título para o cartão",
      });
      return;
    }

    setIsSaving(true);
    try {
      const updated = await apiRequest<CardDTO>(`/api/cards/${card.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim(),
          status,
          priority,
          categoryId: categoryId || null,
          goalId: goalId || null,
          tags,
        }),
      });
      onCardUpdated(updated);
      toast({
        variant: "success",
        title: "Alterações salvas",
      });
      onClose();
    } catch (error) {
      toast({
        variant: "error",
        title: "Erro ao salvar cartão",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Tente novamente em alguns instantes.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCard = async () => {
    if (isDeleting || isSaving) {
      return;
    }
    setIsDeleting(true);
    try {
      await apiRequest<void>(`/api/cards/${card.id}`, {
        method: "DELETE",
      });
      onClose();
      onCardDeleted(card.id);
      toast({
        variant: "success",
        title: "Cartão excluído",
      });
    } catch (error) {
      setIsDeleting(false);
      toast({
        variant: "error",
        title: "Erro ao excluir cartão",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Tente novamente em alguns instantes.",
      });
    }
  };

  const handleAddTask = async () => {
    const cleanTitle = newTaskTitle.trim();
    if (!cleanTitle || isAddingTask) {
      return;
    }

    setIsAddingTask(true);
    try {
      const createdTask = await apiRequest<TaskDTO>(
        `/api/cards/${card.id}/tasks`,
        {
          method: "POST",
          body: JSON.stringify({ title: cleanTitle, done: false }),
        },
      );
      applyTasksUpdate((prev) => [...prev, createdTask]);
      setNewTaskTitle("");
    } catch (error) {
      toast({
        variant: "error",
        title: "Erro ao adicionar passo",
        description:
          error instanceof ApiClientError
            ? error.message
            : "Tente novamente em alguns instantes.",
      });
    } finally {
      setIsAddingTask(false);
    }
  };

  const handleToggleTask = async (task: TaskDTO) => {
    if (busyTaskIds.has(task.id)) {
      return;
    }

    const previousDone = task.done;
    const nextDone = !previousDone;

    applyTasksUpdate((prev) =>
      prev.map((item) =>
        item.id === task.id ? { ...item, done: nextDone } : item,
      ),
    );

    setBusyTaskIds((prev) => new Set(prev).add(task.id));
    try {
      const updatedTask = await apiRequest<TaskDTO>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ done: nextDone }),
      });
      applyTasksUpdate((prev) =>
        prev.map((item) => (item.id === updatedTask.id ? updatedTask : item)),
      );
    } catch (error) {
      applyTasksUpdate((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, done: previousDone } : item,
        ),
      );
      toast({
        variant: "error",
        title: "Erro ao atualizar tarefa",
        description:
          error instanceof ApiClientError
            ? error.message
            : "A alteração foi revertida.",
      });
    } finally {
      setBusyTaskIds((prev) => {
        const next = new Set(prev);
        next.delete(task.id);
        return next;
      });
    }
  };

  const handleDeleteTask = async (task: TaskDTO) => {
    if (busyTaskIds.has(task.id)) {
      return;
    }

    applyTasksUpdate((prev) => prev.filter((item) => item.id !== task.id));

    setBusyTaskIds((prev) => new Set(prev).add(task.id));
    try {
      await apiRequest<void>(`/api/tasks/${task.id}`, {
        method: "DELETE",
      });
    } catch (error) {
      applyTasksUpdate((prev) => {
        if (prev.some((item) => item.id === task.id)) {
          return prev;
        }
        return [...prev, task].sort((a, b) => a.position - b.position);
      });
      toast({
        variant: "error",
        title: "Erro ao remover tarefa",
        description:
          error instanceof ApiClientError
            ? error.message
            : "A tarefa foi restaurada.",
      });
    } finally {
      setBusyTaskIds((prev) => {
        const next = new Set(prev);
        next.delete(task.id);
        return next;
      });
    }
  };

  return (
    <form onSubmit={handleSaveCard} className="flex flex-col min-h-0 flex-1">
      {/* Modal Header */}
      <header className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-outline-variant bg-surface-container-low shrink-0">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <FileEdit
            className="h-5 w-5 text-primary shrink-0"
            aria-hidden="true"
          />
          <input
            id="modal-card-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-label="Título do cartão"
            placeholder="Título da ideia ou tarefa"
            maxLength={160}
            className="w-full bg-transparent border-0 p-0 font-headline text-lg sm:text-[22px] font-semibold leading-7 text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
          />
        </div>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={onClose}
          disabled={isDeleting || isSaving}
          aria-label="Fechar detalhes do cartão"
          className="shrink-0"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </header>

      {/* Modal Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6 overflow-y-auto flex-1">
        {/* Left Column: Editable Properties & Checklist */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Description */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant">
              Descrição
            </span>
            <Textarea
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Descreva o contexto, hipótese ou próximos passos desta ideia…"
              maxLength={5000}
            />
          </label>

          {/* 4 Metadata Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface-variant">
                Categoria
              </span>
              <Select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                <option value="">Sem categoria</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface-variant">
                Status
              </span>
              <Select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as CardStatus)
                }
              >
                {(Object.keys(CARD_STATUS_LABELS) as CardStatus[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {CARD_STATUS_LABELS[key]}
                    </option>
                  ),
                )}
              </Select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface-variant">
                Prioridade
              </span>
              <Select
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as CardPriority)
                }
              >
                {(Object.keys(CARD_PRIORITY_META) as CardPriority[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {CARD_PRIORITY_META[key].label}
                    </option>
                  ),
                )}
              </Select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface-variant">
                Objetivo vinculado
              </span>
              <Select
                value={goalId}
                onChange={(event) => setGoalId(event.target.value)}
              >
                <option value="">Nenhum objetivo</option>
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          {/* Tags Editor */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-on-surface-variant">
              Tags
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {tags.map((tagName) => (
                <span
                  key={tagName}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-surface-container-high text-on-surface border border-outline-variant px-2.5 py-1 font-mono text-xs"
                >
                  <span>#{tagName}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tagName)}
                    aria-label={`Remover tag #${tagName}`}
                    className="text-outline hover:text-on-surface transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}

              {showTagInput ? (
                <div className="inline-flex items-center gap-1.5">
                  <Input
                    type="text"
                    value={newTag}
                    onChange={(event) => setNewTag(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleAddTag();
                      } else if (event.key === "Escape") {
                        event.stopPropagation();
                        setShowTagInput(false);
                        setNewTag("");
                      }
                    }}
                    placeholder="ex.: python"
                    aria-label="Nome da nova tag"
                    autoFocus
                    className="w-32 py-1 px-2 text-xs font-mono"
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleAddTag}
                  >
                    OK
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowTagInput(true)}
                  className="inline-flex items-center gap-1 rounded-sm bg-surface-container-lowest text-primary border border-outline-variant px-2.5 py-1 text-xs font-medium hover:border-primary/50 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Adicionar tag</span>
                </button>
              )}
            </div>
          </div>

          {/* Checklist: Próximos passos */}
          <section
            aria-label="Próximos passos"
            className="flex flex-col gap-3 pt-4 border-t border-outline-variant"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-[15px] font-semibold text-on-surface">
                Próximos passos
              </h2>
              <span className="font-mono text-xs text-primary tabular-nums">
                {doneTasks}/{totalTasks} concluídos ({progressPct}%)
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
              <div
                className={cn(
                  "h-full w-full origin-left rounded-full transition-transform duration-200 ease-out",
                  progressPct === 100 && totalTasks > 0
                    ? "bg-success"
                    : "bg-primary-container",
                )}
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>

            {/* Task Items */}
            <div className="flex flex-col gap-1.5">
              {tasks.length === 0 ? (
                <p className="text-xs text-outline py-2">
                  Nenhum passo adicionado ainda. Quebre esta ideia em ações
                  pequenas abaixo.
                </p>
              ) : (
                tasks.map((task) => {
                  const isBusy = busyTaskIds.has(task.id);
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-sm bg-surface-container-lowest border border-outline-variant hover:border-primary/40 transition-colors group"
                    >
                      <button
                        type="button"
                        onClick={() => void handleToggleTask(task)}
                        disabled={isBusy}
                        aria-pressed={task.done}
                        aria-label={
                          task.done
                            ? `Desmarcar tarefa ${task.title}`
                            : `Concluir tarefa ${task.title}`
                        }
                        className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <motion.span
                          animate={
                            task.done && !prefersReducedMotion
                              ? { scale: [0.85, 1.12, 1] }
                              : { scale: 1 }
                          }
                          transition={{ duration: 0.18 }}
                          className={cn(
                            "w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors",
                            task.done
                              ? "bg-primary-container border-primary-container text-on-primary-container"
                              : "bg-surface-container border-outline",
                          )}
                        >
                          {task.done ? (
                            <Check
                              className="h-3 w-3 stroke-[3]"
                              aria-hidden="true"
                            />
                          ) : null}
                        </motion.span>
                        <span
                          className={cn(
                            "text-sm leading-snug break-words",
                            task.done
                              ? "text-outline line-through"
                              : "text-on-surface",
                          )}
                        >
                          {task.title}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDeleteTask(task)}
                        disabled={isBusy}
                        aria-label={`Excluir tarefa ${task.title}`}
                        className="text-outline hover:text-danger transition-colors p-1 rounded-sm opacity-75 group-hover:opacity-100 cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Add New Task Inline */}
            <div className="flex items-center gap-2 pt-1">
              <Input
                type="text"
                value={newTaskTitle}
                onChange={(event) => setNewTaskTitle(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void handleAddTask();
                  }
                }}
                placeholder="Adicionar próximo passo…"
                aria-label="Novo próximo passo"
                maxLength={200}
                disabled={isAddingTask}
              />
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => void handleAddTask()}
                disabled={isAddingTask || newTaskTitle.trim().length === 0}
              >
                {isAddingTask ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Adicionar passo</span>
              </Button>
            </div>
          </section>
        </div>

        {/* Right Column: Sugestões do JARVIS (Phase 4 Preview HUD) */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          <section className="rounded-md bg-surface-container-low border border-primary/35 p-4 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="h-4 w-4 text-primary shrink-0"
                  aria-hidden="true"
                />
                <h2 className="font-title text-[15px] font-semibold text-on-surface">
                  Sugestões do JARVIS
                </h2>
              </div>
              <span className="font-mono text-[11px] text-primary bg-primary/10 border border-primary/30 px-2 py-0.5 rounded-sm">
                Ativo na Fase 4 (Gemini API)
              </span>
            </div>

            {/* Tactical Radar SVG + Segmented Precision Gauges */}
            <div className="rounded-sm bg-surface-container-lowest border border-outline-variant p-3.5 flex flex-col sm:flex-row items-center gap-4 opacity-85">
              <svg
                width="104"
                height="96"
                viewBox="0 0 112 104"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <polygon
                  points="56,10 98,82 14,82"
                  stroke="var(--jarvis-outline-variant)"
                  strokeWidth="1"
                />
                <polygon
                  points="56,28 82,73 30,73"
                  stroke="var(--jarvis-outline-variant)"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <line
                  x1="56"
                  y1="54"
                  x2="56"
                  y2="10"
                  stroke="var(--jarvis-outline-variant)"
                  strokeWidth="1"
                />
                <line
                  x1="56"
                  y1="54"
                  x2="98"
                  y2="82"
                  stroke="var(--jarvis-outline-variant)"
                  strokeWidth="1"
                />
                <line
                  x1="56"
                  y1="54"
                  x2="14"
                  y2="82"
                  stroke="var(--jarvis-outline-variant)"
                  strokeWidth="1"
                />
                <polygon
                  points="56,24 80,72 34,70"
                  fill="var(--jarvis-primary-container)"
                  fillOpacity="0.18"
                  stroke="var(--jarvis-primary-container)"
                  strokeWidth="1.5"
                  strokeDasharray="3 2"
                />
                <circle cx="56" cy="24" r="3" fill="var(--jarvis-primary)" />
                <circle cx="80" cy="72" r="3" fill="var(--jarvis-success)" />
                <circle cx="34" cy="70" r="3" fill="var(--jarvis-warning)" />
              </svg>

              <div className="flex-1 w-full flex flex-col gap-3">
                {/* Potencial */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-on-surface-variant">
                      Potencial
                    </span>
                    <span className="font-mono text-xs text-outline tabular-nums">
                      Aguardando IA
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    <span className="h-1.5 rounded-sm bg-primary/35" />
                    <span className="h-1.5 rounded-sm bg-primary/35" />
                    <span className="h-1.5 rounded-sm bg-primary/20" />
                    <span className="h-1.5 rounded-sm bg-surface-container-highest" />
                    <span className="h-1.5 rounded-sm bg-surface-container-highest" />
                  </div>
                </div>

                {/* Esforço */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-on-surface-variant">
                      Esforço
                    </span>
                    <span className="font-mono text-xs text-outline tabular-nums">
                      Aguardando IA
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    <span className="h-1.5 rounded-sm bg-warning/40" />
                    <span className="h-1.5 rounded-sm bg-warning/25" />
                    <span className="h-1.5 rounded-sm bg-surface-container-highest" />
                    <span className="h-1.5 rounded-sm bg-surface-container-highest" />
                    <span className="h-1.5 rounded-sm bg-surface-container-highest" />
                  </div>
                </div>

                {/* Custo */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-on-surface-variant">
                      Custo
                    </span>
                    <span className="font-mono text-xs text-outline tabular-nums">
                      Aguardando IA
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    <span className="h-1.5 rounded-sm bg-success/40" />
                    <span className="h-1.5 rounded-sm bg-surface-container-highest" />
                    <span className="h-1.5 rounded-sm bg-surface-container-highest" />
                    <span className="h-1.5 rounded-sm bg-surface-container-highest" />
                    <span className="h-1.5 rounded-sm bg-surface-container-highest" />
                  </div>
                </div>
              </div>
            </div>

            {/* Phase 4 Tactical Explanation */}
            <div className="rounded-sm bg-surface-container-lowest border border-outline-variant p-3.5 flex flex-col gap-2">
              <p className="text-xs font-medium text-on-surface">
                Análise tática automática em breve
              </p>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Na Fase 4, o JARVIS conectado à Gemini API vai avaliar
                automaticamente o esforço, custo e potencial desta ideia e
                sugerir até 3 próximos passos acionáveis para adicionar ao
                checklist com um clique.
              </p>
            </div>
          </section>
        </aside>
      </div>

      {/* Modal Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-outline-variant bg-surface-container-low shrink-0">
        <div>
          {confirmingDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-danger font-medium">
                Confirmar exclusão?
              </span>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  void handleDeleteCard();
                }}
                disabled={isDeleting || isSaving}
              >
                {isDeleting ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                Excluir agora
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
              disabled={isSaving || isDeleting}
              className="text-danger hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Excluir cartão</span>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onClose}
            disabled={isSaving || isDeleting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={isSaving || isDeleting}
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>Salvar alterações</span>
          </Button>
        </div>
      </footer>
    </form>
  );
}
