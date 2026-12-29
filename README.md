# JARVIS — Organizador de Tarefas

Segundo cérebro pessoal para transformar **ideias faladas ou escritas** em cartões organizados num quadro Kanban, ligados a objetivos com metas reais, checklists de execução, análise com IA (Gemini + Evals), cronômetro Pomodoro de 30 minutos e exportação de dados em JSON/CSV.

Construído com **Next.js 16 (App Router)**, **TypeScript (strict)**, **Prisma + SQLite** (pronto para migração trivial para PostgreSQL), **Zod**, **dnd-kit**, **Framer Motion** e interface em **macOS Dark Mode + Liquid Glass** seguindo as *Apple Human Interface Guidelines*.

---

## Principais funcionalidades

- **Captura rápida por texto e voz (pt-BR):** escreva ou dite uma ideia pelo microfone (Web Speech API nativa do navegador, sem custo) e crie cartões instantaneamente.
- **Organização e análise com IA (Gemini API + Modo Local + Evals):**
  - **Organizar com IA:** transforma um pensamento solto em cartão estruturado com categoria, prioridade, tags, 3 próximos passos no checklist e leitura tática.
  - **Despejo de ideias:** cola um texto longo com várias ideias e separa automaticamente em múltiplos cartões.
  - **Sugestões do JARVIS no cartão:** gera leitura estratégica, notas de **Esforço, Custo e Potencial (1–5)** e 3 próximos passos adicionáveis ao checklist com 1 clique.
  - **Suíte de Evals:** benchmark determinístico com 9 cenários reais para medir objetivamente a qualidade das saídas da IA.
- **Quadro Kanban arrastável:** 4 colunas (`Ideia`, `Validando`, `Em execução`, `Concluído`) com drag-and-drop por mouse e teclado (`@dnd-kit`), filtros por texto (insensível a acentos), categoria, tag e objetivo, e persistência transacional.
- **Objetivos com progresso real:** anéis de progresso calculados automaticamente a partir dos cartões e checklists vinculados.
- **Modo Foco (Pomodoro 30 min):** cronômetro com precisão por timestamp, pausas curta (5 min) e longa (15 min), alerta sonoro via Web Audio API, checklist interativo do cartão em foco e histórico salvo no banco.
- **Painel e Exportação de Dados:** KPIs reais da semana, gráficos por status/categoria, alerta de ideias paradas há mais de 7 dias e download em **JSON** (backup completo) e **CSV** (UTF-8 com BOM para Excel/Pandas e proteção contra *CSV Formula Injection*).

---

## Arquitetura

```text
src/
├── app/
│   ├── page.tsx, objetivos/, painel/, foco/, configuracoes/  # Páginas (Server Components + Suspense)
│   └── api/                                                  # Rotas HTTP finas (validação Zod + status semântico)
├── components/                                               # Componentes React (macOS Dark Mode + Liquid Glass)
├── features/                                                 # Regras de negócio isoladas de HTTP + testes
│   ├── ai/          # Cliente Gemini REST puro, heurística local, Evals
│   ├── cards/       # Kanban, movimentação transacional, tags
│   ├── categories/  # Categorias e slugs
│   ├── export/      # Exportação JSON e CSV seguro
│   ├── focus/       # Sessões Pomodoro e telemetria de foco
│   ├── goals/       # Metas e cálculo puro de progresso
│   └── tasks/       # Checklists com cascata
├── lib/             # Prisma singleton, helpers HTTP, serializadores
└── types/           # DTOs tipados derivados dos schemas Zod
prisma/              # schema.prisma portátil (SQLite → PostgreSQL), migrations e seed
.agents/skills/      # Skills reutilizáveis de engenharia, design e esteira AI Squad
```

---

## Como rodar localmente

### Pré-requisitos
- Node.js 22+ ou 24+

### Passos
```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env

# 3. Criar banco SQLite local e popular com dados de exemplo
npx prisma migrate dev
npm run db:seed

# 4. Rodar em desenvolvimento
npm run dev
```

Acesse `http://localhost:3000`.

### Ativando a Gemini API real (opcional)
Sem chave configurada, o JARVIS funciona automaticamente no **Modo Local** para você testar todos os fluxos de IA. Para usar o modelo **Gemini** real:
1. Gere uma chave gratuita em [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
2. Crie um arquivo `.env.local` na raiz (ignorado pelo Git) com:
   ```env
   GEMINI_API_KEY="sua-chave-aqui"
   ```
3. Reinicie `npm run dev`.

---

## Qualidade e testes

```bash
npm run lint          # ESLint
npx tsc --noEmit      # Checagem estrita de tipos TypeScript
npm test              # 69 testes automatizados (Vitest + banco SQLite de teste isolado + Evals)
npm run build         # Build de produção Next.js 16 (Turbopack + Partial Prerender)
```

---

Desenvolvido por **Elias** ([github.com/ogsousa7](https://github.com/ogsousa7)) como parte da jornada **Tech Career 2027**.
