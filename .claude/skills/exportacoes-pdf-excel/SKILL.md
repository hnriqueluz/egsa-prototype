---
name: exportacoes-pdf-excel
description: Usar ao alterar geração, colunas, layout, unidade convertida ou filtros dos relatórios Excel e PDF em src/utils/exportExcel.ts, src/utils/exportPdf.ts e src/utils/exportIndividualPdf.ts.
---

# Skill: Exportações PDF e Excel

## Referências canônicas (não duplicar aqui)
- Regras de exportação e lista de possíveis inconsistências: `docs/BUSINESS_RULES.md`
- Contrato da entidade `GasReceipt` e catálogo `GasItem`: `docs/DATA_CONTRACT.md`

## Regras críticas observadas no código (`visto no código`)
1. **Unidade da quantidade convertida**:
   - Na ficha individual (`src/utils/exportIndividualPdf.ts:105-106`), usar sempre `getConvertedUnitLabel(receipt.unit, receipt.conversionFactor)` de `src/data/constants.ts` (não usar string `'m³'` fixa, pois `GAS EMPILHADEIRA` resulta em `'un.'` e itens em `Kg`/`Litros`/`Unidades`/`Tonelada` preservam sua unidade).
   - Nota: `exportExcel.ts:105` atualmente exibe `'m³'` no card consolidado (registrado como `[possível inconsistência]` em `docs/BUSINESS_RULES.md`).
2. **Bloqueio de lista vazia**:
   - `exportReceiptsToExcel` (`exportExcel.ts:16-19`) e `exportReceiptsToPdf` (`exportPdf.ts:6-9`) retornam imediatamente com `alert` se `receipts` estiver vazio.
3. **Estrutura do Excel (`exportExcel.ts`)**:
   - Gera duas abas com `xlsx-js-style`: `'Recebimentos de Gases'` (19 colunas `A`–`S`, merges definidos em `ws['!merges']`, linha de totais consolidados) e `'Catálogo Mestre & Regras'` (lendo `GAS_CATALOG` e destacando a exceção de `GAS EMPILHADEIRA`). Ao adicionar/remover colunas na Aba 1, atualizar `totalCols`, `ws['!merges']`, `ws['!cols']` e os índices da linha de totais.
4. **Estrutura dos PDFs (`exportPdf.ts` e `exportIndividualPdf.ts`)**:
   - `exportPdf.ts`: A4 paisagem (`orientation: 'landscape'`), cabeçalho institucional `#17365D` (`rgb(23, 54, 93)`), 5 blocos KPI e tabela `jspdf-autotable`.
   - `exportIndividualPdf.ts`: A4 retrato (`orientation: 'portrait'`), seções 1 a 6 (seção 6 condicional a `receipt.observations`) e área de 2 assinaturas (`sigBoxY` limitado a `pageHeight - 45`).
5. **Controle de acesso na UI**:
   - Exportações globais no `Header.tsx:51-77` verificam `isMasterAuthenticated` antes de chamar os utilitários.
