---
name: padrao-ui
description: Padrões para criar telas e componentes React do JARVIS (Next.js + Tailwind v4 + shadcn/ui) seguindo o design do Stitch em design/. Use ao criar ou alterar qualquer página ou componente visual.
---

# Padrão de UI

## Fonte da verdade visual
1. Leia também a skill `design-pro-anti-slop` (`.agents/skills/design-pro-anti-slop/SKILL.md`) para evitar visual genérico de IA e aplicar direção de arte, assets visuais e animações intencionais.
2. `design/DESIGN.md`: cores, tipografia, espaçamentos, componentes (gerado no Stitch).
3. `design/screens/`: HTML/imagens de referência das telas.
Se algo não estiver no design, escolha a opção mais consistente com ele e **avise no resumo**.

## Regras
- **Tokens, não valores soltos**: cores e fontes do DESIGN.md viram variáveis CSS / tema do Tailwind em `src/app/globals.css`. Componentes usam as classes do tema, nunca hex direto.
- **shadcn/ui primeiro**: antes de criar um componente base (botão, input, modal, select), use o equivalente do shadcn (`npx.cmd shadcn@latest add <componente>`).
- **Server vs Client**: página = Server Component que busca dados; partes interativas (Kanban, captura por voz, modal) = Client Components pequenos com `"use client"`.
- **Componentes** em `src/components/<area>/NomeComponente.tsx`, um componente por arquivo, props tipadas.
- **Textos da interface em pt-BR.**

## Estados obrigatórios
Toda tela/lista deve tratar: **carregando**, **vazio** (com chamada para ação, ex.: "Capture sua primeira ideia"), **erro** (mensagem amigável + tentar de novo) e **sucesso**.

## Acessibilidade mínima
- Botões só com ícone têm `aria-label` (ex.: microfone: "Gravar ideia por voz").
- Navegável por teclado (Tab/Enter/Esc fecha modal). Foco visível.
- Contraste legível no tema escuro.
- Drag-and-drop (dnd-kit) com suporte a teclado.

## Responsividade
Desktop primeiro (1440px), mas sem quebrar em 768px e 390px (sidebar vira menu).

## Checklist final
- [ ] Bate com a tela de referência do Stitch
- [ ] Os 4 estados tratados
- [ ] Sem cores fora do tema
- [ ] Lint e `tsc --noEmit` limpos
