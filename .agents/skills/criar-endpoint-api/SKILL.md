---
name: criar-endpoint-api
description: Passo a passo para criar ou alterar uma rota de API no Next.js (App Router) com validação Zod, Prisma e testes. Use sempre que for criar/alterar endpoints em src/app/api ou lógica de dados em src/features.
---

# Criar endpoint de API

## Antes de começar
1. Leia o guia de Route Handlers da versão instalada: `node_modules/next/dist/docs/` (procure por "route handlers"). APIs mudam entre versões.
2. Confirme se o modelo já existe em `prisma/schema.prisma`. Se precisar mudar o schema, rode `npx.cmd prisma migrate dev --name <descricao>`.

## Camadas (sempre nesta ordem)
1. **Schema Zod** em `src/features/<dominio>/schemas.ts`
   - `createXSchema`, `updateXSchema` (parcial). Tipos via `z.infer`.
   - Mensagens de erro em pt-BR.
2. **Serviço** em `src/features/<dominio>/service.ts`
   - Funções puras de regra de negócio + acesso ao Prisma (`src/lib/db.ts`).
   - Nada de `Request`/`Response` aqui: deve ser testável isoladamente.
3. **Rota** em `src/app/api/<recurso>/route.ts` (e `[id]/route.ts`)
   - Só faz: ler entrada → `schema.safeParse` → chamar serviço → responder JSON.

## Convenções de resposta
| Situação | Status | Corpo |
|---|---|---|
| Sucesso (leitura/edição) | 200 | o recurso |
| Criado | 201 | o recurso criado |
| Removido | 204 | vazio |
| Entrada inválida | 400 | `{ "error": "Dados inválidos", "details": <issues do Zod> }` |
| Não encontrado | 404 | `{ "error": "<Recurso> não encontrado" }` |
| Erro inesperado | 500 | `{ "error": "Erro interno" }` (logar o erro real no servidor, nunca vazar stack) |

## Testes (obrigatório)
- Vitest em `src/features/<dominio>/service.test.ts`: caminho feliz, entrada inválida, recurso inexistente, casos extremos (string vazia, limites).
- Rodar: `npx.cmd vitest run`.

## Checklist final
- [ ] Zod valida tudo que vem do cliente
- [ ] Sem `any`; tipos vêm do schema
- [ ] Erros com status e mensagem corretos
- [ ] Testes passando, lint e `tsc --noEmit` limpos
