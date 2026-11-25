# Regras de Negócio

Cada regra abaixo cita o local exato no código e classifica sua origem como:
- **visto no código**: comportamento implementado diretamente no código-fonte atual.
- **validar com a EGSA**: regra operacional/comercial implementada no protótipo cuja confirmação de negócio depende da equipe EGSA.
- **possível inconsistência**: divergência observada entre arquivos ou telas do próprio código.

---

## 1. Acesso e papéis de usuário

- **[visto no código]** Existem 3 modos de acesso na interface (`AccessMode` em `src/types/index.ts:76`): `'welcome'`, `'patio'` e `'master'`.
- **[visto no código]** O modo pátio libera apenas o `FormularioRecebimento` sem exigir login (`src/App.tsx:52-86`, `src/components/Header.tsx:39-42`).
- **[visto no código]** As abas `dashboard` e `historico` (exibida como "Tabela" em `Header.tsx:93`), as ações de editar/excluir registros (`TabelaAnalitica.tsx:207-227`, `ReceiptDetailModal.tsx:253-278`) e os botões globais de exportação Excel/PDF no cabeçalho (`Header.tsx:51-77, 163-183`) exigem `isMasterAuthenticated`.
- **[visto no código]** A autenticação atual ocorre somente no navegador comparando usuário (case-insensitive) e senha (case-sensitive após `.trim()`) contra `MASTER_ACCOUNTS` (`src/context/GasReceiptContext.tsx:159-162`, `src/data/masterUsers.ts:9-28`), todos com `role: 'master'`.
- **[validar com a EGSA]** Confirmar se a operação no pátio permanecerá sem login por usuário individual ou se operadores deverão se autenticar para rastreabilidade (`criadoPorEmail` / `criadoPorUid` existem apenas em `firebase-blueprint.json:76-83` e não são preenchidos no código).
- **[possível inconsistência]** O botão de ficha PDF individual aparece na `TabelaAnalitica.tsx:189-198` e `DashboardGerencial.tsx:1428-1437` (ambos atrás de autenticação master) e no `ReceiptDetailModal.tsx:42-52, 242-251`, enquanto `MasterLoginModal` é exibido apenas para abas restritas e exportação global do `Header`.

---

## 2. Catálogo de gases, fornecedores e setores

- **[visto no código]** O catálogo `GAS_CATALOG` possui 15 itens fixos em código (`src/data/constants.ts:3-129`): 11 de `White Martins`, 1 de `Messer` e 3 de `Copa Energia`.
- **[visto no código]** Setores permitidos (`SECTORS` em `src/data/constants.ts:131-141`): `Criogenia`, `Vaso`, `Semi Acabado`, `Montagem Final`, `UBR`, `Reforma`, `Banco de Corte`, `Cozinha`, `Oficina`.
- **[visto no código]** Unidades permitidas (`UNITS` em `src/data/constants.ts:143-151`): `Cilindros`, `Cesta`, `m³`, `Litros`, `Kg`, `Unidades`, `Tonelada`.
- **[visto no código]** No formulário de pátio (`FormularioRecebimento.tsx:296-303, 827-837`), selecionar um gás preenche automaticamente `unit = found.defaultUnit` e exibe o `supplier` homologado como somente leitura.
- **[validar com a EGSA]** Confirmar se a lista de 15 gases, 3 fornecedores e 9 setores reflete integralmente o escopo operacional da unidade.
- **[possível inconsistência]** No modal de edição (`EditReceiptModal.tsx:424-453`), usuários autenticados podem escolher `"Outro / Especificação Manual"` e alterar `supplier` manualmente de forma independente do gás selecionado, diferentemente do bloqueio aplicado em `FormularioRecebimento.tsx`.

---

## 3. Motor de conversão matemática

- **[visto no código]** Definido em `calculateConversion(gasFullName, unit, quantity)` (`src/data/constants.ts:159-189`):
  1. Sanitiza quantidade: `Math.max(0, isNaN(quantity) ? 0 : quantity)` (`constants.ts:164`).
  2. **Regra prioritária**: se `gasFullName.toUpperCase().includes('GAS EMPILHADEIRA')`, o fator é sempre `1` independentemente da unidade (`constants.ts:166-171`).
  3. Caso contrário (`constants.ts:173-182`):
     - `Cilindros` / `cilindro` → fator `10`
     - `Cesta` / `cestas` → fator `120`
     - Demais unidades (`m³`, `Litros`, `Kg`, `Unidades`, `Tonelada`) → fator `1`
  4. Cálculo: `Math.round(sanitizedQty * factor * 100) / 100` (`constants.ts:184`, exceto no retorno antecipado de `GAS EMPILHADEIRA`).
- **[visto no código]** Rótulo da unidade convertida (`getConvertedUnitLabel` em `src/data/constants.ts:194-205`):
  - `m³` / `m3` → `'m³'`
  - `kg` → `'kg'`
  - `litros` / `l` → `'L'`
  - `tonelada` / `t` → `'t'`
  - `unidades` / `un` → `'un.'`
  - `cilindros` / `cilindro` / `cesta` / `cestas` → `'m³'` se `factor > 1`, senão `'un.'` (caso do `GAS EMPILHADEIRA`).
- **[validar com a EGSA]** Confirmar todos os fatores (`Cilindros = 10`, `Cesta = 120`, exceção `GAS EMPILHADEIRA = 1`) e confirmar se um cilindro de argônio/hélio/acetileno ou cilindro de 9,4 m³ (`GAS-010`) usa mesmo fator 10 uniforme ou deveria ter fator específico por item.

---

## 4. Conferência e cálculo de status geral

- **[visto no código]** Definido em `calculateOverallStatus(qtyCheck, pkgCondition, docCheck)` (`src/data/constants.ts:210-222`):
  - Retorna `'divergencia'` se `qtyCheck === 'Com divergência'` OU `pkgCondition === 'Não conforme'` OU `docCheck === 'Com divergência'`.
  - Senão, retorna `'pendente'` se `qtyCheck === 'Pendente'` OU `docCheck === 'Pendente'`.
  - Senão, retorna `'conforme'`.
- **[visto no código]** No formulário (`FormularioRecebimento.tsx:71-73`), os três campos iniciam pré-selecionados como `'Conforme'`.
- **[validar com a EGSA]** Confirmar se iniciar os 3 checks como `'Conforme'` por padrão é desejado na operação de pátio ou se deveria exigir marcação explícita do conferente.

---

## 5. Submissão do formulário, rascunho e animação de sucesso

- **[visto no código]** Campos validados no envio de `FormularioRecebimento.tsx:318-331`: `selectedGas` obrigatório, `quantity > 0` obrigatório e `responsiblePerson.trim()` obrigatório. `invoiceNumber` é opcional (quando vazio, grava `'Sem NF'` em `FormularioRecebimento.tsx:337`).
- **[visto no código]** Rascunho automático salvo no `localStorage` (`egsa_receipt_form_draft_v3`) sempre que campos mudam fora dos estados `'saving'` e `'success'` (`FormularioRecebimento.tsx:87-161`).
- **[visto no código]** Ao submeter, abre `SaveSuccessAnimationModal`, grava via `addReceipt`, reinicia os campos (`selectedGas`, `invoiceNumber`, anexos, `observations`, `photoDataUrl`, reseta `quantity = 1` e tríade para `'Conforme'`, removendo rascunho) mantendo `date`, `time`, `sector` e `responsiblePerson` (`FormularioRecebimento.tsx:278-294, 367-369`).
- **[visto no código]** A animação (`SaveSuccessAnimationModal.tsx:13-138`) dura `2.6s` sem loop e libera os botões `"Novo Recebimento"` e `"Ver no Dashboard"` apenas quando `saveState === 'success'` e a animação termina (`isCompleted`, linha 142).

---

## 6. Evidência fotográfica, carimbo e anexos de NF

- **[visto no código]** Fotos enviadas no `FormularioRecebimento.tsx:228-233` (galeria) e `CameraCaptureModal.tsx:114-141` (câmera/galeria) passam por `applyWatermark` (`src/utils/watermark.ts`), que redimensiona até 1280px de largura, adiciona barra com título institucional, data/hora, NF, responsável e prefixo do gás, e gera JPEG qualidade `0.82`.
- **[visto no código]** Limites no `FormularioRecebimento.tsx`: galeria máx. `8MB` (linha 220); anexo NF (PDF ou imagem) máx. `5MB` (linha 248).
- **[visto no código]** Na edição (`EditReceiptModal.tsx`), foto tem limite `5MB` (linha 127) e anexo NF tem limite `2MB` (linha 144).
- **[visto no código]** No OCR (`FormularioRecebimento.tsx:173-209`), ao anexar NF, chama `POST /api/ocr`; se o endpoint falhar ou estiver indisponível, tenta extrair `\d{4,9}` do nome do arquivo quando `invoiceNumber` está vazio.
- **[visto no código]** O backend `server.js:13, 54-81` aceita JSON até `15mb`, envia o anexo inline para o modelo `'gemini-3.8-flash'` e retorna `{ invoiceNumber }`.

---

## 7. Exportações e métricas

- **[visto no código]** `exportReceiptsToExcel` (`src/utils/exportExcel.ts`): bloqueia lista vazia com `alert`, gera arquivo `.xlsx` com 2 abas (`Recebimentos de Gases` com 19 colunas A–S + quadro de KPIs + linha de totais; `Catálogo Mestre & Regras` com `GAS_CATALOG` e regra especial para `GAS EMPILHADEIRA`).
- **[visto no código]** `exportReceiptsToPdf` (`src/utils/exportPdf.ts`): bloqueia lista vazia com `alert`, gera PDF A4 paisagem com 5 KPIs e tabela paginada.
- **[visto no código]** `exportIndividualReceiptPdf` (`src/utils/exportIndividualPdf.ts`): gera ficha A4 retrato com seções 1–6 e 2 campos de assinatura física (conferente EGSA e motorista/transportador), exibindo unidade convertida via `getConvertedUnitLabel` (`exportIndividualPdf.ts:105-106`).
- **[visto no código]** Dashboard (`DashboardGerencial.tsx:1155-1249`): gráfico `LineChart` temporal por data (`volume`, `count` ou `both`), widget de clima (`weather.ts`, fallback Paulínia/SP) e top 8 lançamentos recentes (`slice(0, 8)` na linha 1350).

---

## 8. Possíveis inconsistências identificadas no código

1. **[possível inconsistência] Rótulo fixo `'m³'` em totais mistos**: `TabelaAnalitica.tsx:467`, `DashboardGerencial.tsx:719, 881, 1159, 1173` e `exportExcel.ts:105` exibem `'m³'` para `convertedQuantity` total mesmo quando o conjunto filtrado mistura `Kg`, `Litros`, `Unidades`, `Tonelada` ou `GAS EMPILHADEIRA` (`un.`), enquanto `exportIndividualPdf.ts:105-106` respeita `getConvertedUnitLabel`.
2. **[possível inconsistência] Valores de enum PT no blueprint vs aplicação**:
   - `PackageCondition` na UI/tipos (`src/types/index.ts:17`, `FormularioRecebimento.tsx:1055`, `EditReceiptModal.tsx:559`) usa `'Não conforme'`, enquanto `firebase-blueprint.json:58` descreve `'Com avaria'` (normalizado na leitura em `receiptsRepository.ts:39`).
   - `DocCheck` na UI/tipos (`src/types/index.ts:18`) usa `'Conforme' | 'Com divergência' | 'Pendente'`, enquanto `firebase-blueprint.json:62` descreve `'Sim, Não, Pendente'` (normalizado parcialmente para `'Não'` em `receiptsRepository.ts:43`).
3. **[possível inconsistência] Upload de foto na edição sem carimbo**: `EditReceiptModal.tsx:124-139` lê o arquivo diretamente com `FileReader` sem chamar `applyWatermark`, diferentemente de `FormularioRecebimento.tsx` e `CameraCaptureModal.tsx`.
4. **[possível inconsistência] Limites diferentes de anexo entre criação e edição**: NF de `5MB` e foto de `8MB` em `FormularioRecebimento.tsx:220, 248` versus `2MB` e `5MB` em `EditReceiptModal.tsx:127, 144`.
5. **[possível inconsistência] Edição permite fornecedor divergente do gás e item manual**: `EditReceiptModal.tsx:424-453` libera troca independente de fornecedor e gás manual; `FormularioRecebimento.tsx:827-837` vincula fornecedor ao catálogo.
6. **[possível inconsistência] Filtros declarados sem UI**: `FilterState` (`src/types/index.ts:65-66`) e `GasReceiptContext.tsx:366-374` implementam `gasType` e `quantityCheck`, mas nem `DashboardGerencial.tsx` nem `TabelaAnalitica.tsx` renderizam controles para preenchê-los.
7. **[possível inconsistência] Fallback silencioso de OCR em `npm run dev`**: quando `/api/ocr` retorna erro ou 404 (como ocorre ao rodar apenas Vite sem proxy), `FormularioRecebimento.tsx:192-209` exibe mensagem neutra/extração por nome sem alertar que o serviço OCR não respondeu.
8. **[possível inconsistência] Regra de `GAS EMPILHADEIRA` sem arredondamento**: `calculateConversion` (`constants.ts:166-171`) retorna `sanitizedQty * 1` direto, enquanto o caminho padrão (`constants.ts:184`) arredonda com `Math.round(... * 100) / 100`.
9. **[possível inconsistência] Chave de aba `'historico'` vs rótulo `'Tabela'`**: `ViewTab` em `src/types/index.ts:78` define `'historico'`, exibido como `'Tabela'` em `Header.tsx:93`.
10. **[possível inconsistência] Fontes diferentes entre `index.html` e `src/index.css`**: `index.html:16` carrega `Plus Jakarta Sans` + `JetBrains Mono`, enquanto `src/index.css:2` importa `Inter` + `JetBrains Mono` após `@import "tailwindcss"` (gerando warning CSS no Vite).
11. **[possível inconsistência] Sincronização ignora coleção remota vazia**: `GasReceiptContext.tsx:217` só atualiza `receipts` se `remoteList.length > 0`, mantendo `INITIAL_RECEIPTS_DATA` ou cache local se o Firestore remoto tiver 0 documentos.
