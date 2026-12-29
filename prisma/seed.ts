import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  {
    name: "Conteúdo/Vídeo",
    slug: "conteudo-video",
    color: "#8B5CF6",
  },
  {
    name: "Produto Digital",
    slug: "produto-digital",
    color: "#06B6D4",
  },
  {
    name: "Estudos",
    slug: "estudos",
    color: "#3B82F6",
  },
  {
    name: "Negócio",
    slug: "negocio",
    color: "#10B981",
  },
  {
    name: "Pessoal",
    slug: "pessoal",
    color: "#F59E0B",
  },
] as const;

const SAMPLE_GOALS = [
  {
    id: "seed-goal-30-videos",
    title: "Postar 30 vídeos em 60 dias",
    description:
      "Construir consistência de publicação para crescer audiência e documentar a jornada de independência digital.",
    targetDate: new Date("2027-03-01T23:59:59.000Z"),
    status: "ACTIVE",
  },
  {
    id: "seed-goal-low-ticket",
    title: "Lançar primeiro produto low ticket",
    description:
      "Validar, produzir e colocar no ar o primeiro produto digital de entrada do Independência Digital.",
    targetDate: new Date("2027-04-15T23:59:59.000Z"),
    status: "ACTIVE",
  },
  {
    id: "seed-goal-python-002",
    title: "Concluir Aula 002 de Python",
    description:
      "Dominar estruturas de dados em Python: sets, Counter, defaultdict, deque, filas, pilhas, tuplas e hashabilidade.",
    targetDate: new Date("2027-02-01T23:59:59.000Z"),
    status: "ACTIVE",
  },
] as const;

const SAMPLE_CARDS = [
  {
    id: "seed-card-roteiro-rotina",
    title: "Roteiro: como estou construindo o JARVIS do zero",
    description:
      "Vídeo curto mostrando o bastidor da arquitetura do segundo cérebro e como uso agentes de IA no dia a dia.",
    status: "IDEA",
    priority: "MEDIUM",
    position: 0,
    categorySlug: "conteudo-video",
    goalId: "seed-goal-30-videos",
    tags: ["reels", "jarvis", "bastidores"],
    tasks: [
      {
        id: "seed-task-roteiro-1",
        title: "Escrever gancho de 3 segundos",
        done: false,
        position: 0,
      },
      {
        id: "seed-task-roteiro-2",
        title: "Gravar tela do quadro Kanban",
        done: false,
        position: 1,
      },
    ],
  },
  {
    id: "seed-card-ideia-oferta",
    title: "Pesquisa de dor para produto low ticket de automação",
    description:
      "Validar com a audiência qual dor tem maior urgência: organização com IA ou automações práticas em Python.",
    status: "VALIDATING",
    priority: "HIGH",
    position: 0,
    categorySlug: "produto-digital",
    goalId: "seed-goal-low-ticket",
    tags: ["low-ticket", "validacao", "independencia-digital"],
    tasks: [
      {
        id: "seed-task-oferta-1",
        title: "Criar enquete nos stories com 3 temas",
        done: true,
        position: 0,
      },
      {
        id: "seed-task-oferta-2",
        title: "Conversar com 5 seguidores no direct",
        done: false,
        position: 1,
      },
      {
        id: "seed-task-oferta-3",
        title: "Definir promessa e preço inicial",
        done: false,
        position: 2,
      },
    ],
  },
  {
    id: "seed-card-python-deque",
    title: "Praticar deque, filas, pilhas e tuplas em Python",
    description:
      "Finalizar os exercícios práticos restantes da Aula 002 focando em complexidade e hashabilidade.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    position: 0,
    categorySlug: "estudos",
    goalId: "seed-goal-python-002",
    tags: ["python", "estruturas-de-dados", "tech-career-2027"],
    tasks: [
      {
        id: "seed-task-python-1",
        title: "Revisar exercícios de sets, Counter e defaultdict",
        done: true,
        position: 0,
      },
      {
        id: "seed-task-python-2",
        title: "Implementar fila de tarefas usando collections.deque",
        done: true,
        position: 1,
      },
      {
        id: "seed-task-python-3",
        title: "Resolver desafio de hashabilidade e tuplas imutáveis",
        done: false,
        position: 2,
      },
    ],
  },
  {
    id: "seed-card-alinhamento-brayan",
    title: "Alinhar calendário editorial da semana com o Brayan",
    description:
      "Definir os 4 vídeos da semana do Independência Digital e dividir tarefas de roteiro e edição.",
    status: "IN_PROGRESS",
    priority: "MEDIUM",
    position: 1,
    categorySlug: "negocio",
    goalId: "seed-goal-30-videos",
    tags: ["independencia-digital", "planejamento"],
    tasks: [
      {
        id: "seed-task-brayan-1",
        title: "Listar 4 pautas com maior potencial de retenção",
        done: true,
        position: 0,
      },
      {
        id: "seed-task-brayan-2",
        title: "Bater martelo nos dias de gravação",
        done: false,
        position: 1,
      },
    ],
  },
  {
    id: "seed-card-setup-pomodoro",
    title: "Organizar rotina diária de blocos Pomodoro de 30 min",
    description:
      "Separar horários fixos para estudos de Python, criação de conteúdo e construção de projetos.",
    status: "DONE",
    priority: "LOW",
    position: 0,
    categorySlug: "pessoal",
    goalId: "seed-goal-python-002",
    tags: ["rotina", "pomodoro"],
    tasks: [
      {
        id: "seed-task-pomodoro-1",
        title: "Definir 2 blocos fixos de estudo pela manhã",
        done: true,
        position: 0,
      },
      {
        id: "seed-task-pomodoro-2",
        title: "Configurar revisão rápida no fim do dia",
        done: true,
        position: 1,
      },
    ],
  },
] as const;

async function main() {
  const categoryBySlug = new Map<string, string>();

  for (const category of DEFAULT_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        color: category.color,
      },
      create: {
        name: category.name,
        slug: category.slug,
        color: category.color,
      },
    });
    categoryBySlug.set(saved.slug, saved.id);
  }

  for (const goal of SAMPLE_GOALS) {
    await prisma.goal.upsert({
      where: { id: goal.id },
      update: {
        title: goal.title,
        description: goal.description,
        targetDate: goal.targetDate,
        status: goal.status,
      },
      create: {
        id: goal.id,
        title: goal.title,
        description: goal.description,
        targetDate: goal.targetDate,
        status: goal.status,
      },
    });
  }

  for (const card of SAMPLE_CARDS) {
    const categoryId = categoryBySlug.get(card.categorySlug) ?? null;
    const tagConnections = card.tags.map((name) => ({
      where: { name },
      create: { name },
    }));

    await prisma.card.upsert({
      where: { id: card.id },
      update: {
        title: card.title,
        description: card.description,
        status: card.status,
        priority: card.priority,
        position: card.position,
        categoryId,
        goalId: card.goalId,
        tags: {
          set: [],
          connectOrCreate: tagConnections,
        },
      },
      create: {
        id: card.id,
        title: card.title,
        description: card.description,
        status: card.status,
        priority: card.priority,
        position: card.position,
        categoryId,
        goalId: card.goalId,
        tags: {
          connectOrCreate: tagConnections,
        },
      },
    });

    for (const task of card.tasks) {
      await prisma.task.upsert({
        where: { id: task.id },
        update: {
          title: task.title,
          done: task.done,
          position: task.position,
          cardId: card.id,
        },
        create: {
          id: task.id,
          title: task.title,
          done: task.done,
          position: task.position,
          cardId: card.id,
        },
      });
    }
  }

  console.log(
    `Seed concluído: ${DEFAULT_CATEGORIES.length} categorias, ${SAMPLE_GOALS.length} objetivos e ${SAMPLE_CARDS.length} cartões.`,
  );
}

main()
  .catch((error) => {
    console.error("Erro ao executar seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
