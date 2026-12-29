---
name: esteira-ai-squad
description: Esteira autônoma de engenharia com múltiplos agentes inspirada no AI Squad (Refinamento → Dev isolado → QA + Code Reviewer com caça-teste em paralelo → loop de correção com limites → aprovação humana). Use ao orquestrar entregas maiores ou tarefas paralelas em qualquer projeto.
---

# Esteira AI Squad (Orquestração Profissional de Agentes)

Manual reutilizável para conduzir funcionalidades de ponta a ponta com qualidade de produção e segregação real de responsabilidades.

## 1. Papéis e Segregação de Funções (Regra de Ouro)
**Quem implementa nunca aprova.** Cada papel tem responsabilidade clara:

| Papel | Responsabilidade | Permissão |
|---|---|---|
| **Operador / Tech Lead (Humano)** | Escolhe prioridade/WIP, aprova critérios de negócio, faz merge final e deploy | Decisão final |
| **Coordenador (Agente principal)** | Gerencia fila, dispara subagentes, controla limite de tentativas e reporta ao humano | Orquestração |
| **Refinamento** | Cruza a tarefa com o código existente e escreve critérios de aceite verificáveis (*Dado X, quando Y, então Z*) antes de codar | Somente leitura |
| **Desenvolvedor (Subagente)** | Implementa em **worktree/branch isolada** (`workspace: "share"` ou `"branch"` quando houver tarefas paralelas), escreve testes, roda `lint`, `tsc`, testes e `build` | Escrita isolada |
| **QA (Subagente / Browser)** | Valida critério por critério no ambiente real (navegador, API, mobile), coleta evidências/prints | Teste real |
| **Code Reviewer (Subagente)** | Revisa arquitetura, segurança, contratos e executa **caça-teste** (detecta testes falsos positivos ou inúteis) em paralelo ao QA | Somente leitura |

## 2. Fluxo Passo a Passo
1. **Refinamento:** definir critérios objetivos e mensuráveis antes de escrever código. Se houver dúvida de negócio, perguntar ao humano.
2. **Desenvolvimento:** o Dev implementa somente o escopo do card, cria testes reais e prova que `lint`, `tsc`, testes e `build` passam no commit atual.
3. **Validação em Paralelo (Quality Gate):**
   - **QA** testa cada critério de aceite no app real (sem confiar só em mock).
   - **Code Reviewer** audita o diff e faz **caça-teste** em paralelo.
4. **Loop de Correção:**
   - Se **QA ou Reviewer** reprovarem, ambos os feedbacks voltam juntos para o Dev corrigir.
   - **Commit zera aprovações:** qualquer novo commit invalida aprovações anteriores e exige nova verificação do que mudou.
   - **Limite de 5 reprovações seguidas:** se a tarefa falhar 5 vezes, pare o loop e consulte o humano para fatiar o card ou mudar a estratégia.
5. **Pronto para Revisão Humana:** somente com QA + Reviewer aprovados no mesmo SHA/estado final, o trabalho fica pronto para revisão e merge humano.

## 3. Etapas Sempre Humanas
Nunca automatize sem autorização explícita:
- Merge na branch principal de produção (`main`) quando houver PR aberto.
- Deploy em produção ou migrações destrutivas de banco de produção.
- Alteração de segredos, credenciais ou infraestrutura crítica.

## 4. Controle de Custo e Paralelismo
- Mantenha o WIP controlado (ex.: no máximo 2–3 devs simultâneos em tarefas realmente independentes para evitar conflitos de merge e gasto excessivo de tokens).
- Use modelos mais leves para tarefas mecânicas/navegador quando apropriado e reserve modelos mais fortes para arquitetura, implementação complexa e revisão crítica.
