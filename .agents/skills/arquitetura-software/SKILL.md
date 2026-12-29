---
name: arquitetura-software
description: Boas práticas de arquitetura de software para projetos Next.js (App Router) + TypeScript + Prisma + APIs. Inspirada em vercel-labs/next-best-practices, superpowers e backend-architect. Use ao planejar módulos, modelar banco, criar serviços ou revisar arquitetura.
---

# Arquitetura de Software (Next.js + TypeScript)

Guia reutilizável para manter o código limpo, escalável, rápido e fácil de manter — do MVP até produção.

## 1. Arquitetura em Camadas (Separação de Responsabilidades)
Nunca misture interface, HTTP e regra de negócio no mesmo arquivo:
```
UI (src/components/, src/app/**/page.tsx)
   ↓ chama API ou Server Actions / Server Components
Rotas HTTP finas (src/app/api/**/route.ts) — só valida Zod e devolve HTTP
   ↓ chama
Domínio / Serviços (src/features/<dominio>/service.ts + schemas.ts) — regras puras + Prisma
   ↓ usa
Infraestrutura (src/lib/db.ts, src/lib/ai.ts, src/lib/api-response.ts)
```
- **Regra de ouro**: se amanhã você trocar o Next.js por uma CLI ou um agente do JARVIS, `src/features/` continua funcionando sem depender de `Request`/`Response`.

## 2. Performance e Fronteiras no Next.js App Router
Baseado em `vercel-labs/next-best-practices`:
- **Elimine waterfalls (Crítico)**: nunca faça `await` em série para consultas independentes; use `Promise.all([getCards(), getGoals(), getCategories()])`.
- **Server Components por padrão**: busque dados no servidor perto de onde são usados. Use `"use client"` apenas em componentes folha que precisam de estado, eventos, `dnd-kit`, `Web Speech API` ou `framer-motion`.
- **Bundle enxuto**: evite importar bibliotecas pesadas (ex.: gráficos) no bundle inicial de páginas que não usam; prefira carregamento dinâmico (`next/dynamic`) quando aplicável.
- **Next.js 16**: lembre que `params` e `searchParams` em páginas e Route Handlers são `Promise` e devem ser aguardados com `await`.

## 3. Modelagem de Dados e Portabilidade (Pensando em Engenharia de Dados)
- **Zero lock-in de banco**: use tipos e relações padrão do Prisma para que migrar de SQLite para PostgreSQL exija apenas trocar `provider` e `DATABASE_URL`.
- **Integridade referencial**: use chaves estrangeiras explícitas, `onDelete: Cascade` para filhos dependentes (`Card -> Task`) e `onDelete: SetNull` para referências opcionais (`Goal -> Card`).
- **Timestamps e auditoria**: mantenha `createdAt` e `updatedAt` em entidades principais — isso viabiliza dashboards semanais, alertas ("ideias paradas há 7 dias") e futuros pipelines analíticos.

## 4. Contratos, Erros e Segurança
- **Fonte única da verdade**: o schema Zod define tanto a validação em runtime quanto o tipo TypeScript (`z.infer`).
- **Falhe cedo e com clareza**: erros de domínio mapeiam para HTTP semântico (`400` validação, `404` não encontrado, `409` conflito/duplicidade, `500` inesperado sem vazar stack trace).
- **Segredos e IA só no servidor**: chaves de API ficam em `.env.local` (nunca `NEXT_PUBLIC_*`) e chamadas a LLMs passam exclusivamente por rotas/serviços de servidor.

## 5. Decisões Arquiteturais Leves (Mini-ADR)
Antes de adicionar uma biblioteca nova ou mudar um padrão estrutural, registre brevemente:
1. **Contexto**: qual problema real estamos resolvendo?
2. **Decisão**: o que escolhemos?
3. **Trade-off**: o que ganhamos e o que abrimos mão?

Evite overengineering: resolva o problema atual com limpeza para evoluir depois.
