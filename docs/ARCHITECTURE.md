# Arquitetura da Aplicação

## Visão em camadas

1. **Apresentação (`src/components/`)**
   - `WelcomeLanding.tsx`: seleção inicial entre modo pátio (`FormularioRecebimento`) e login administrativo (`MasterLoginModal`).
   - `Header.tsx`: navegação entre abas (`formulario`, `dashboard`, `historico` exibida como "Tabela"), indicador de conexão e atalhos de exportação.
   - `FormularioRecebimento.tsx`: entrada de recebimentos no pátio, rascunho automático, conversão em tempo real, anexo de NF (OCR), captura/galeria de foto e modal de confirmação animado (`SaveSuccessAnimationModal.tsx`).
   - `DashboardGerencial.tsx`: painel analítico com indicadores em grade ou pilha 3D (`CardSwap.tsx`), filtros em tempo real, gráfico temporal (`recharts`), widget climático (`weather.ts`) e lista recente.
   - `TabelaAnalitica.tsx`: tabela virtualizada (`react-window`) com ordenação por coluna, legenda e ações por registro (`ReceiptDetailModal.tsx`, `EditReceiptModal.tsx`, `DeleteConfirmModal.tsx`).
   - `PhotoModal.tsx`: visualização ampliada de imagens carimbadas ou PDFs anexados em Data URL.

2. **Estado e regras de aplicação (`src/context/GasReceiptContext.tsx`)**
   - Provê `useGasReceipts()` com lista de recebimentos, `filteredReceipts`, aba ativa, filtros, modais selecionados, sessão administrativa client-side e notificações toast.
   - Recebe `repository?: ReceiptsRepository` por injeção (padrão `firestoreReceiptsRepository`), aplicando atualização otimista antes de persistir via repositório e sincronizando cache em `localStorage`.

3. **Acesso a dados (`src/data/receiptsRepository.ts` + `src/firebase.ts`)**
   - `ReceiptsRepository` define `subscribe`, `create`, `update`, `remove`, `uploadPhoto` e `checkConnection`.
   - `firestoreReceiptsRepository` encapsula todo uso de `firebase/firestore` na coleção `recebimentos` e normaliza leitura/escrita dos campos PT e EN.
   - `src/firebase.ts` inicializa o app Firebase a partir de `firebase-applet-config.json` e exporta `db` (usando `firestoreDatabaseId`) e `testFirebaseConnection`.

4. **Domínio estático e utilitários (`src/data/`, `src/utils/`)**
   - `src/data/constants.ts`: catálogo `GAS_CATALOG`, setores `SECTORS`, unidades `UNITS`, motor de cálculo `calculateConversion`, `getConvertedUnitLabel`, `calculateOverallStatus` e carga inicial `INITIAL_RECEIPTS_DATA`.
   - `src/utils/watermark.ts`: redimensiona imagem (máx. 1280px) e desenha barra inferior com carimbo em `<canvas>` gerando JPEG em Data URL.
   - `src/utils/exportExcel.ts`, `exportPdf.ts`, `exportIndividualPdf.ts`: geração de planilhas `.xlsx` (`xlsx-js-style`) e PDFs (`jspdf` / `jspdf-autotable`) inteiramente no navegador.
   - `src/utils/weather.ts`: consulta geolocalização do navegador e API externa `api.open-meteo.com`.

5. **Backend HTTP e OCR (`server.js`)**
   - Servidor Express na porta `PORT` (padrão `3000`) com limite JSON de `15mb`.
   - `POST /api/ocr`: recebe `{ fileDataUrl, fileName }`, extrai `mimeType` e payload base64 e envia para o SDK `@google/genai` usando `process.env.GEMINI_API_KEY`.
   - `GET /health` e `GET /healthz`: respostas de verificação de saúde (`200 OK`).
   - Arquivos estáticos servidos de `dist/` (ou raiz caso `dist/` não exista), com fallback para `index.html`.

## Fluxo de entrada e persistência de um recebimento

1. O operador preenche `FormularioRecebimento.tsx` (estado salvo continuamente no rascunho local `egsa_receipt_form_draft_v3`).
2. Ao anexar foto pela câmera (`CameraCaptureModal.tsx`) ou galeria, `applyWatermark` aplica o carimbo institucional em Canvas e armazena Data URL no estado do formulário.
3. Ao enviar, `addReceipt` insere o registro imediatamente no estado React com ID temporário (`rec-<timestamp>`), grava foto/dados pelo `ReceiptsRepository.create`, substitui o ID pelo retornado e exibe `SaveSuccessAnimationModal`.
4. Se a chamada ao repositório lançar exceção, o registro permanece no estado local e no `localStorage` (`egsa_gas_receipts_v3`), mantendo operação offline no cliente (`GasReceiptContext.tsx:279-284`).

## Fluxo de OCR de Nota Fiscal

1. No `FormularioRecebimento.tsx:244-270`, ao selecionar imagem ou PDF (máx. 5 MB), o arquivo é convertido em Data URL e salvo como anexo.
2. `processOcrForInvoice` envia `POST /api/ocr` com `{ fileDataUrl, fileName }`.
3. `server.js:39-81` instancia `GoogleGenAI` com `process.env.GEMINI_API_KEY` e solicita JSON `{ "invoiceNumber": "..." }`, com fallback regex `\d{4,9}` sobre a resposta textual do modelo.
4. Se `/api/ocr` falhar (incluindo execução isolada com `npm run dev`, onde não há proxy `/api`), `FormularioRecebimento.tsx:192-209` aplica regex `\d{4,9}` sobre `fileName` e preenche o campo se estiver vazio.

## Autenticação atual e limites

- **Escopo atual**: autenticação puramente client-side (`GasReceiptContext.tsx:159-185`) validando contra `MASTER_ACCOUNTS` em `src/data/masterUsers.ts` e gravando sessão em `localStorage`/`sessionStorage`.
- `src/firebase.ts` não inicializa Firebase Authentication; portanto, chamadas diretas ao Firestore ocorrem sem `request.auth`. Detalhes e riscos estão consolidados em `docs/HANDOFF.md`.
