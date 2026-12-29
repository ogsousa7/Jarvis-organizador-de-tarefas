---
name: code-review
description: Roteiro de code review para entregas do JARVIS (bugs, segurança, arquitetura, legibilidade) com relatório priorizado e didático. Use ao revisar um diff, um commit ou uma funcionalidade antes de considerá-la concluída.
---

# Code review

## Como obter o que revisar
- `git diff` (não commitado) ou `git diff <commit>~1 <commit>` / `git log -p -n <N>`.
- Leia também os arquivos tocados por inteiro quando o contexto importar.

## O que verificar (em ordem de prioridade)
1. **Correção**: faz o que deveria? Casos extremos (vazio, null, limites, IDs inexistentes)? Condições de corrida em atualizações otimistas?
2. **Segurança**: entrada validada com Zod no servidor? Segredos fora do código? Nada de dados sensíveis em logs/respostas? Chamadas de IA só no servidor?
3. **Arquitetura**: regra de negócio em `features/`, não em componente/rota? Respeita a estrutura do `AGENTS.md`? Server vs Client Components bem escolhidos?
4. **Tipos**: sem `any`, sem `as` desnecessário, tipos derivados dos schemas.
5. **Testes (Modo Caça-Teste — Anti-Falsos Positivos)**:
   - Verifique se os testes cobrem caminho feliz, erros e casos extremos.
   - **Caçe testes falsos positivos ou inúteis**: sinalize como problema qualquer teste que sempre passa por assert vazio/fraco (`expect(result).toBeDefined()` sem validar valor), mock que substitui a própria lógica testada, teste que não exercita o comportamento real do usuário ou que ignora erro silenciosamente.
   - Confirme que os testes falhariam de verdade se a regra de negócio fosse quebrada.
6. **Legibilidade**: nomes claros, funções pequenas, sem código morto ou duplicado.
7. **UI** (se houver): segue `design/DESIGN.md`, estados vazios/erro, acessibilidade.

Evite apontar gosto pessoal como problema. Evite sugerir overengineering.

## Relatório (formato obrigatório)
```markdown
## Code review: <escopo>
**Veredito:** ✅ Aprovar | 🔧 Aprovar após ajustes | ❌ Refazer

### 🔴 Crítico (bloqueia)
- `arquivo.ts:linha`: problema → sugestão de correção

### 🟡 Importante
- ...

### 🟢 Sugestões
- ...

### 📚 Para o Elias aprender
1 a 3 conceitos que apareceram nesta entrega, explicados de forma simples (ex.: "por que validar no servidor e não só no formulário").
```
