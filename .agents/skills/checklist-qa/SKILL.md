---
name: checklist-qa
description: Roteiro de QA para testar uma funcionalidade do JARVIS ponta a ponta (testes automatizados + teste real no navegador) e produzir um relatório. Use antes de declarar qualquer funcionalidade pronta.
---

# Checklist de QA

## 1. Verificações automáticas
Rodar e anotar o resultado de cada um:
```powershell
npm.cmd run lint
npx.cmd tsc --noEmit
npx.cmd vitest run
npx.cmd playwright test   # quando houver testes e2e
```

## 2. Teste manual no navegador
Subir o app (`npm.cmd run dev`) e testar como usuário real:
- **Caminho feliz**: o fluxo principal funciona do início ao fim.
- **Entradas ruins**: campo vazio, texto enorme (1000+ caracteres), emojis, acentos.
- **Persistência**: recarregar a página e confirmar que os dados continuam lá.
- **Estados**: lista vazia, carregando, erro (ex.: API fora).
- **Teclado**: Tab/Enter/Esc funcionam; foco visível.
- **Tamanhos**: 1440px, 768px e 390px.
- **Console do navegador**: sem erros vermelhos.

## 3. Testes e2e (Playwright)
Para cada fluxo principal novo, criar um teste em `tests/e2e/<fluxo>.spec.ts` que reproduza o caminho feliz.

## 4. Relatório (formato obrigatório)
```markdown
## QA: <funcionalidade>
**Resultado:** ✅ Aprovado | ⚠️ Aprovado com ressalvas | ❌ Reprovado

| Verificação | Resultado | Observação |
|---|---|---|
| Lint / Tipos / Unit / E2E | ✅/❌ | ... |
| Caminho feliz | ✅/❌ | ... |
| ... | | |

### Bugs encontrados
1. **[Severidade: alta/média/baixa]** Descrição, passos para reproduzir, esperado vs. obtido.
```
Nunca marcar como aprovado algo que não foi executado de fato.
