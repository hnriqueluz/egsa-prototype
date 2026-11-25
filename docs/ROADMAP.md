# Roadmap — Evoluções Futuras

> **Estado:** Proposta, não decidido. Nenhuma funcionalidade abaixo está implementada nem aprovada para execução sem validação da EGSA e da equipe técnica.

---

## Proposta: Cadastro dinâmico e importação do catálogo de gases

### Motivação
Atualmente o catálogo está estático em `src/data/constants.ts:3-129` (`GAS_CATALOG` com 15 itens), exigindo alteração de código e novo deploy para incluir, editar ou inativar gases e códigos internos.

### Estrutura atual do item (`GasItem` em `src/types/index.ts:22-29`)
Campos existentes hoje no protótipo:
- `id` (`string`) — identificador interno usado como `value` do `<select>` em `FormularioRecebimento.tsx:797`
- `code` (`string`) — código do gás (exibido nas listagens, tabela e PDFs)
- `name` (`string`) — descrição curta do gás
- `fullName` (`string`) — rótulo composto usado no select e em `calculateConversion`
- `supplier` (`'White Martins' | 'Messer' | 'Copa Energia'`) — fornecedor homologado
- `defaultUnit` (`UnitType`) — unidade preenchida automaticamente ao selecionar o gás

### Campos mínimos propostos para cadastro/importação
- `code` (código único do item / ERP)
- `name` (descrição do produto)
- `supplier` (fornecedor homologado — requer decidir se fornecedores passam a ser dinâmicos ou continuam enumerados)
- `defaultUnit` (unidade padrão dentro de `UnitType`)
- `conversionFactorOverride` opcional (para suportar exceções como `GAS EMPILHADEIRA` sem depender de `includes(...)` no texto em `constants.ts:166`)
- `active` (`boolean`, para desativar itens sem apagar histórico)

### Perguntas abertas para decisão antes de implementar
1. **Formato de importação**: planilha `.xlsx` / `.csv` carregada por administrador na UI, ou sincronização direta via API do ERP corporativo?
2. **Persistência do catálogo**: coleção no banco adotado (ver `docs/adr/0001-banco-de-dados-em-aberto.md`), mantendo `GAS_CATALOG` apenas como fallback offline?
3. **Controle de acesso (RBAC)**: quais papéis poderão criar, editar, importar em lote ou inativar itens do catálogo?
4. **Tratamento de códigos duplicados na importação**: rejeitar planilha inteira, atualizar descrição/fornecedor do código existente (upsert) ou pular duplicados exibindo relatório?
5. **Impacto em recebimentos históricos**: ao editar descrição, fornecedor ou fator de um gás, os recebimentos já gravados devem permanecer imutáveis como snapshot da data da entrega?
6. **Versionamento e exceções de conversão**: regras especiais (como a exceção atual do `GAS EMPILHADEIRA`) serão configuráveis por item ou fixas no motor de cálculo?

### Critérios de aceite propostos (quando aprovado)
- [ ] Apenas usuários autenticados com permissão administrativa conseguem cadastrar, editar, importar ou inativar gases.
- [ ] Recebimentos já gravados no histórico preservam `gasCode`, `gasName`, `gasFullName`, `supplier`, `conversionFactor` e `convertedQuantity` originais mesmo após edição ou inativação de um item no catálogo.
- [ ] Itens marcados como inativos não aparecem para seleção em novos lançamentos no `FormularioRecebimento`, mas continuam visíveis em filtros e relatórios históricos.
- [ ] Importação em lote valida colunas obrigatórias, unidade válida e códigos duplicados antes de persistir, exibindo resumo de linhas aceitas e rejeitadas.
- [ ] Regras de conversão (`calculateConversion`) continuam produzindo resultado idêntico para todos os itens existentes.
