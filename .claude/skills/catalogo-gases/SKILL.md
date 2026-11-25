---
name: catalogo-gases
description: Usar ao consultar, ajustar ou estender GAS_CATALOG, SECTORS, UNITS ou regras de calculateConversion e getConvertedUnitLabel em src/data/constants.ts e seu uso em formulários e modais.
---

# Skill: Catálogo de Gases e Conversão

## Referências canônicas (não duplicar aqui)
- Regras de catálogo, conversão e possíveis inconsistências: `docs/BUSINESS_RULES.md`
- Proposta futura para cadastro/importação dinâmica: `docs/ROADMAP.md`
- Contrato `GasItem` e `GasReceipt`: `docs/DATA_CONTRACT.md`

## Regras críticas observadas no código (`visto no código`)
1. **Fonte única das listas e cálculos (`src/data/constants.ts`)**:
   - `GAS_CATALOG` (linhas 3–129), `SECTORS` (linhas 131–141) e `UNITS` (linhas 143–151) alimentam `FormularioRecebimento.tsx`, `EditReceiptModal.tsx`, `DashboardGerencial.tsx` e a Aba 2 de `exportExcel.ts`.
   - Ao alterar ou adicionar `SupplierName`, `UnitType` ou `SectorType`, manter sincronizados os tipos em `src/types/index.ts:1-29` e os `<optgroup>`/`<select>` hardcoded de fornecedores em `FormularioRecebimento.tsx:803-823`, `EditReceiptModal.tsx:403-423, 449-451` e `DashboardGerencial.tsx:1050-1054`.
2. **Motor de conversão (`calculateConversion`, `constants.ts:159-189`)**:
   - `GAS EMPILHADEIRA` (verificação por `gasFullName.toUpperCase().includes('GAS EMPILHADEIRA')`) força fator `1` para qualquer unidade.
   - Sem essa exceção: `Cilindros`/`cilindro` usa fator `10`; `Cesta`/`cestas` usa fator `120`; demais unidades usam fator `1`.
   - Não alterar esses fatores sem validação da EGSA e atualização conjunta do texto da Aba 2 em `src/utils/exportExcel.ts:453-459`.
3. **Unidade convertida (`getConvertedUnitLabel`, `constants.ts:194-205`)**:
   - `Cilindros` e `Cesta` retornam `'m³'` quando `factor > 1` e `'un.'` quando `factor <= 1`.
4. **Impacto de remover `GAS_CATALOG`**:
   - Não esvaziar `GAS_CATALOG` enquanto não existir fonte dinâmica substituta, pois `FormularioRecebimento.tsx:796-824` depende dele para permitir qualquer envio.
