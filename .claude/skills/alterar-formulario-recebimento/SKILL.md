---
name: alterar-formulario-recebimento
description: Usar ao modificar campos, validações, rascunho, OCR, foto, animação pós-envio ou CSS responsivo de data/horário/NF em src/components/FormularioRecebimento.tsx e src/index.css.
---

# Skill: Alterar Formulário de Recebimento

## Referências canônicas (não duplicar aqui)
- Regras do formulário, limites de anexos e OCR: `docs/BUSINESS_RULES.md`
- Contrato `GasReceipt` e `ReceiptsRepository`: `docs/DATA_CONTRACT.md`
- Regras visuais e normalização WebKit/iOS: `docs/DESIGN.md`

## Regras críticas observadas no código (`visto no código`)
1. **CSS de Data, Horário e NF (`#formulario-data-horario`)**:
   - `src/index.css:82-155` e `FormularioRecebimento.tsx:520-699` exigem `width: 100%`, `max-width: 100%`, `min-width: 0`, `box-sizing: border-box`, `appearance: none` e altura fixa `48px` para manter `#input-data-recebimento` e `#input-horario-entrega` alinhados com `#input-numero-nf` no iOS/WebKit. Não remover o seletor `#formulario-data-horario` nem seus overrides.
2. **Motor de conversão e status**:
   - Nunca reimplementar conversão no componente; sempre chamar `calculateConversion` e `calculateOverallStatus` de `src/data/constants.ts`.
3. **Ordem de envio e anti-duplicidade**:
   - `handleSubmit` (`FormularioRecebimento.tsx:314-379`) valida `selectedGas`, `quantity > 0` e `responsiblePerson.trim()`, abre `SaveSuccessAnimationModal`, aguarda `addReceipt`, salva resumo, muda `saveState` para `'success'` e executa `resetFormFields()` (preservando `date`, `time`, `sector` e `responsiblePerson` e removendo `egsa_receipt_form_draft_v3`).
4. **Animação de confirmação (`SaveSuccessAnimationModal.tsx`)**:
   - Só libera os botões `"Novo Recebimento"` e `"Ver no Dashboard"` quando `saveState === 'success'` e a timeline de `2.6s` termina (`isCompleted`, linha 142).
5. **Carimbo fotográfico e OCR**:
   - Câmera (`CameraCaptureModal.tsx`) e galeria (`FormularioRecebimento.tsx:228-233`) devem continuar passando por `applyWatermark` (`src/utils/watermark.ts`).
   - O envio de NF chama `POST /api/ocr` (`FormularioRecebimento.tsx:173`) enviando `{ fileDataUrl, fileName }` sem expor chave de API no frontend.
6. **Persistência**:
   - Toda gravação deve passar por `addReceipt` do `useGasReceipts()`, nunca importando `firebase/firestore` diretamente no componente.
