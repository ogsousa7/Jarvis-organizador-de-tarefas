---
name: design-pro-anti-slop
description: Direção de arte, prevenção de "manias de IA" (anti-AI-slop), riqueza visual (imagens/SVGs/ilustrações) e animações/micro-interações intencionais para interfaces web de alto nível. Inspirada em anthropics/frontend-design, pbakaus/impeccable, Leonxlnx/taste-skill e vercel-labs/web-design-guidelines. Use ao criar ou refinar qualquer design no Stitch ou código Front-end.
---

# Design Pro & Anti-AI-Slop

Esta skill elimina o visual genérico de IA ("AI slop") e garante interfaces com identidade, profundidade visual, ritmo e animações profissionais. Reutilizável em qualquer projeto web.

## 1. Lista negra — "Manias de IA" proibidas
Antes de desenhar ou codar, evite explicitamente:
- **Gradientes genéricos roxo/índigo** e brilhos neon borrados sem função.
- **Glassmorphism em tudo** (`backdrop-blur` em cada cartão); reserve transparência sutil apenas para barras flutuantes ou modais.
- **Grades robóticas idênticas** (3 ou 4 cartões com o mesmo peso visual sem ponto focal claro).
- **Badges/pills acima de todo título** e excesso de ícones decorativos repetitivos.
- **Tipografia plana** (tudo no mesmo tamanho/peso sem contraste entre headline, corpo e metadados).
- **Telas estéreis ou vazias**: estados vazios sem ilustração/elemento visual ou cards sem hierarquia real de leitura.
- **Bordas grossas coloridas à esquerda** (`border-l-4`) como muleta de destaque em todos os cards.

## 2. Parâmetros de Direção de Arte (Dials do Projeto)
Ajuste explicitamente no início de cada projeto (valores para o **JARVIS**):
- **`DESIGN_VARIANCE: 6/10`** — Layout funcional e previsível para produtividade diária, mas com hierarquia assimétrica (ex.: barra de captura rápida como herói visual; KPI principal em destaque; painel com ritmo editorial).
- **`MOTION_INTENSITY: 7/10`** — Micro-interações táteis e fluidas (Framer Motion / CSS), sem distrair da execução.
- **`VISUAL_DENSITY: 6/10`** — Confortável para leitura rápida de tarefas, sem parecer planilha apertada nem landing page vazia.

## 3. Riqueza Visual (sem parecer "só caixas de texto")
- **Assets visuais sob medida**: use o agente `image-generator` para criar elementos visuais reais quando agregarem valor (ex.: banner sutil de ambiente no cabeçalho do Painel, ilustração minimalista de estado vazio, capas opcionais para objetivos/projetos) e salve em `public/images/` com `width`/`height` explícitos e `alt`.
- **SVGs técnicos de precisão**: anéis de progresso animados (Objetivos), visualização de onda sonora reativa ao microfone (Captura Rápida), ícone geométrico do núcleo JARVIS e gráficos interativos reais no Painel.
- **Profundidade por camadas tonais + textura sutil**: superfícies em degraus bem definidos + grade/textura técnica muito sutil no fundo (2–4% de opacidade) para tirar o aspecto "chapado".

## 4. Animações e Micro-interações Intencionais
Use **Framer Motion** (ou CSS GPU-friendly) seguindo física natural:
- **Só anime propriedades de compositor**: `transform`, `opacity` e `color` (evite animar `width`/`height`/`top` diretamente).
- **Respeite acessibilidade**: sempre honre `prefers-reduced-motion`.
- **Pontos-chave de motion**:
  1. **Captura por voz**: pulso suave e barras de áudio animadas enquanto escuta.
  2. **Drag-and-drop (Kanban)**: leve inclinação (`rotate: 1.5deg`), escala `1.02` e elevação ao arrastar; encaixe elástico suave ao soltar.
  3. **Entrada de listas/modais**: entrada escalonada (*stagger* de 30–50ms) rápida (150–220ms), nunca lenta demais.
  4. **Conclusão de tarefa/objetivo**: micro-feedback visual no checkbox e na barra/anel de progresso.

## 5. Auditoria de Qualidade (estilo `web-design-guidelines`)
Antes de considerar uma tela pronta, valide no navegador real em **1440px, 768px e 390px**:
- [ ] Existe um ponto focal óbvio na tela em menos de 2 segundos?
- [ ] Números e contadores usam `tabular-nums` (fonte mono) para não "pular" ao atualizar?
- [ ] Contraste legível em texto primário e secundário?
- [ ] Zero corte de texto (clipping), overflow horizontal ou alinhamento quebrado?
- [ ] Foco de teclado (`focus-visible`) nítido em todos os botões, inputs e cards?
- [ ] Nenhum elemento parece "template padrão de IA"?
