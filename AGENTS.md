<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# JARVIS, Organizador de Tarefas: regras do projeto

## Papéis
- **Elias é o Tech Lead.** Ele define o problema, aprova planos e revisa entregas.
- **Os agentes implementam.** Neste projeto, a regra global "deixar o Elias implementar" **não se aplica**: aqui o objetivo é aprender a orquestrar agentes. Depois de cada entrega, explicar ao Elias **o que foi feito, por quê, e os arquivos principais**, em linguagem acessível (ele está aprendendo TypeScript/Next.js).
- Mudanças grandes de arquitetura, novas dependências pesadas, ou apagar arquivos: **pedir aprovação antes**.

## Produto
Segundo cérebro para ideias, objetivos e tarefas da jornada de independência digital do Elias. Ele escreve ou fala uma ideia, e ela vira um **cartão** num quadro Kanban, ligado a **objetivos** e com **tarefas** (checklist).
Plano completo: ver o artefato `plano-produto.md` da conversa de origem. Resumo das fases: 0 Fundação → 1 Dados + API → 2 Interface MVP → 3 QA + Review → 4 IA (Gemini) → 5 Painel/Pomodoro.

## Stack (não trocar sem aprovação)
- **Next.js 16 (App Router) + TypeScript (strict) + React 19**, código em `src/`
- **Tailwind CSS v4** + **shadcn/ui** para componentes
- **Prisma + SQLite** (migração futura para PostgreSQL deve ser trivial: nada de SQL específico do SQLite)
- **Zod** para validar toda entrada de API
- **dnd-kit** para drag-and-drop
- **Web Speech API** (navegador) para voz; **Gemini API** só na Fase 4
- **Vitest** (unitário) + **Playwright** (e2e)
- Windows/PowerShell: usar `npm.cmd` / `npx.cmd` (o `npm.ps1` é bloqueado pela política de execução, e não devemos alterá-la)

## Estrutura de pastas
```
src/
├── app/                 # rotas (páginas e app/api/**/route.ts)
├── components/          # componentes React (ui/ = shadcn)
├── features/<dominio>/  # lógica por domínio: cards, goals, tasks
├── lib/                 # utilitários, cliente Prisma, schemas Zod
└── types/
prisma/                  # schema.prisma e migrações
design/                  # referências do Stitch (DESIGN.md, telas)
tests/                   # e2e (Playwright)
```

## Padrões de código
- Idioma: **código em inglês** (variáveis, funções, arquivos); **interface e mensagens ao usuário em pt-BR**.
- Funções pequenas, nomes descritivos, sem `any`. Tipos derivados dos schemas Zod (`z.infer`).
- Server Components por padrão; `"use client"` só quando precisa de estado/eventos.
- Regras de negócio ficam em `features/`, não dentro de componentes ou rotas.
- Visual: seguir `design/DESIGN.md` (gerado no Stitch). Não inventar cores fora dele.

## Segurança
- Nunca commitar segredos. Chaves em `.env.local` (já ignorado pelo Git). Manter `.env.example` atualizado.
- Validar toda entrada com Zod no servidor; nunca confiar no cliente.
- Chamadas à Gemini API só no servidor.

## Definição de pronto (toda entrega)
1. `npm.cmd run lint` e `npx.cmd tsc --noEmit` sem erros
2. Testes da funcionalidade escritos e passando
3. Testado de verdade (rodar o app / navegador) antes de dizer que funciona
4. Commit pequeno com mensagem clara (Conventional Commits: `feat:`, `fix:`, `chore:`...)
5. Resumo didático para o Elias

## Skills do projeto (`.agents/skills/`)
- `esteira-ai-squad`: fluxo autônomo com segregação de funções, worktree/branch isolada, caça-teste e limite de tentativas
- `design-pro-anti-slop`: direção de arte, anti-"manias de IA", riqueza visual e animações intencionais
- `arquitetura-software`: arquitetura em camadas, performance Next.js App Router e portabilidade de dados
- `criar-endpoint-api`: como criar rotas de API (Zod + Prisma + testes)
- `padrao-ui`: como criar telas/componentes seguindo o design
- `checklist-qa`: como testar uma funcionalidade ponta a ponta
- `code-review`: como revisar uma entrega (inclui modo caça-teste)
