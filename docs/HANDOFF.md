# Handoff Técnico — EGSA Controle de Recebimento de Gases

Este documento consolida pendências técnicas priorizadas, decisões em aberto para o desenvolvedor receptor, itens não verificados em runtime e o registro do que foi limpo/organizado neste pacote. Nenhum valor sensível de configuração ou credencial é copiado aqui (consultar `docs/DATA_INVENTORY.md` para localizar os arquivos).

---

## P0 — Crítico (Segurança e Integridade antes de Produção)

1. **Autenticação apenas client-side (`src/data/masterUsers.ts`, `src/context/GasReceiptContext.tsx`)**
   - **Risco:** Alto. Contas e senhas de acesso ficam no código-fonte/bundle do cliente (`MASTER_ACCOUNTS`) e o login grava sessão apenas em `localStorage`/`sessionStorage`, sem emissão de token verificável no backend ou Firestore.
   - **Ação sugerida:** Integrar provedor de autenticação corporativo / Firebase Auth (ver `docs/INTEGRATIONS.md`) e remover autenticação estática em `src/data/masterUsers.ts`.

2. **Regras do Firestore abertas e placeholder administrativo (`firestore.rules`)**
   - **Risco:** Alto. Em `firestore.rules:45-50`, `/recebimentos/{recebimentoId}` permite `read: if true`, `create` sem exigir `request.auth != null` e `update`/`delete` validando apenas `isValidId(recebimentoId)`. Em `firestore.rules:14-20`, `isMasterAdmin()` usa placeholder genérico com comentário `TODO`.
   - **Ação sugerida:** Não alterar sem configurar Auth antes (quebraria o protótipo). Após integrar Auth real, exigir autenticação nas regras de escrita/leitura conforme política da EGSA e substituir o placeholder administrativo antes do deploy das rules.

3. **Rota `POST /api/ocr` sem autenticação, rate limit ou allowlist de MIME (`server.js:24-86`)**
   - **Risco:** Alto. Qualquer requisição HTTP até 15 MB (`server.js:13`) aciona `@google/genai` usando `GEMINI_API_KEY` sem verificar token de usuário, sem limitar taxa de requisições e sem restringir `mimeType` a uma lista fechada (ex.: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`). Além disso, arquivos reais de NF são enviados a serviço externo de IA (ver `docs/INTEGRATIONS.md`).
   - **Ação sugerida:** Exigir token de sessão válido no header `Authorization`, adicionar rate limiting, validar allowlist de `mimeType` e tamanho real antes de chamar o modelo, e obter aprovação formal da TI sobre o uso da API Gemini para NFs.

4. **Armazenamento de imagens e PDFs em base64 no documento (`src/data/receiptsRepository.ts`)**
   - **Risco:** Médio/Alto. Fotos (`photoDataUrl`/`fotoUrl`) e anexos de NF (`invoiceAttachmentUrl`/`anexoNfUrl`) são salvos inline como Data URL no documento Firestore (limite de 1 MiB por documento) e replicados no `localStorage` (`egsa_gas_receipts_v3`, sujeito a cota de ~5–10 MB do navegador).
   - **Ação sugerida:** Implementar `ReceiptsRepository.uploadPhoto` (e upload de anexo NF) para storage corporativo / Firebase Storage / SharePoint persistindo apenas URLs.

---

## P1 — Importante (Dívida Técnica e Manutenção)

1. **ID mágico e prefixo legado em filtros (`src/data/receiptsRepository.ts:74`, `src/context/GasReceiptContext.tsx:69`)**
   - Ignoram `docSnap.id === 'q5vJBQCKC4Tr40xDziCc'` e prefixo `'egsa-rec-'`. Mantidos porque o Firestore remoto não foi consultado nesta preparação.
   - **Ação sugerida:** Verificar se registros com esse ID/prefixo existem na coleção remota; após limpeza/confirmação, remover ambos os filtros.

2. **Duplicação de schema PT/EN (`src/data/receiptsRepository.ts:19-232`)**
   - Cada criação/atualização grava chaves espelhadas em português (`firebase-blueprint.json`, `firestore.rules`) e inglês (`GasReceipt`).
   - **Ação sugerida:** Definir schema canônico único ao migrar banco/regras (ver `docs/DATA_CONTRACT.md` e `docs/adr/0001-banco-de-dados-em-aberto.md`).

3. **Catch silencioso e fallback sem feedback de falha de rede (`src/context/GasReceiptContext.tsx`, `FormularioRecebimento.tsx`)**
   - Erros de `localStorage` são ignorados silenciosamente; erros de `create`/`update`/`remove` no repositório mantêm mudança apenas local sem fila de retry; falha em `/api/ocr` (inclusive em `npm run dev` sem proxy) cai silenciosamente no fallback de regex sobre o nome do arquivo.
   - **Ação sugerida:** Adicionar proxy `/api` opcional no Vite para dev local, sinalizar quando `/api/ocr` estiver indisponível e revisar estratégia de ressincronização offline se exigido.

4. **Carregamento de `.env` no `server.js`**
   - `dotenv` não é importado em `server.js`. Em execução local com `.env`, iniciar com `node --env-file=.env server.js` (Node 20+) ou injetar variáveis pelo ambiente/orquestrador.

5. **Uso de `window.alert` (`CameraCaptureModal.tsx:147`, `FormularioRecebimento.tsx:221, 249`, `exportExcel.ts:17`, `exportPdf.ts:7`)**
   - Bloqueia thread de UI e viola restrições de iFrame/UX moderna. Substituir por `showToast(..., 'error' | 'info')`.

6. **Cálculos não renderizados no `DashboardGerencial.tsx:285-419`**
   - `sectorChartData`, `gasChartData`, `supplierChartData`, `complianceChartData` e `decisionInsights` são computados no `useMemo`, mas apenas `dailyTrendData` e métricas principais aparecem no JSX atual.

7. **Inconsistências internas listadas em `docs/BUSINESS_RULES.md` (seção 8)**
   - Destacam-se: rótulo `'m³'` fixo em totais mistos (`TabelaAnalitica.tsx:467`, `DashboardGerencial.tsx:719`, `exportExcel.ts:105`), divergência de enum PT entre blueprint e UI (`'Com avaria'`/`'Não'` vs `'Não conforme'`/`'Com divergência'`), foto na edição sem `applyWatermark` (`EditReceiptModal.tsx:124-139`), limites distintos de anexo entre criação e edição, e filtros `gasType`/`quantityCheck` sem UI.

---

## P2 — Melhorias e Polimento

1. **Identificador de modelo OCR não verificado (`server.js:55`)**
   - Hardcoded como `'gemini-3.8-flash'`. Confirmar com chave real da API Gemini ou parametrizar por variável de ambiente se necessário.

2. **Nomenclatura genérica e código legado menor**
   - Chave `'historico'` em `ViewTab` (`src/types/index.ts:78`) para a aba exibida como `"Tabela"`; `index.html:21` lê `egsa_theme_preference` sem alternador de tema; `src/index.css:2` importa Google Fonts após `@import "tailwindcss"` gerando warning no `vite build` (além de divergir de `Plus Jakarta Sans` em `index.html:16`).

3. **Widget climático com fallback fixo (`src/utils/weather.ts`)**
   - Fallback geográfico fixo caso `geolocation` ou `api.open-meteo.com` falhem.

4. **Configuração de hooks `.claude/settings.json`**
   - **Não criada** neste pacote para não inventar sintaxe de hooks do Claude Code sem especificação local verificada. Caso deseje validação automática pós-edição no Claude Code, configure manualmente um hook que execute `npm run lint` ou `npm run build` conforme a versão instalada do CLI.

---

## Decisões pendentes do desenvolvedor

1. **Banco e projeto Firebase**
   - Decidir entre manter o projeto configurado em `firebase-applet-config.json`, apontar para um novo projeto Firebase de desenvolvimento/homologação ou migrar `ReceiptsRepository` para o banco corporativo (`docs/adr/0001-banco-de-dados-em-aberto.md`).
2. **Manter dados atuais ou zerar ambiente**
   - O repositório atual já contém contas e registros sintéticos de demonstração em `src/data/masterUsers.ts` e `src/data/constants.ts`, além de eventualmente existir histórico remoto no projeto Firebase configurado.
   - **Roteiro para zerar dados de demonstração (`derivado do código, não executado`)**:
     - **Atenção crítica**: **NÃO** esvazie `GAS_CATALOG` (`src/data/constants.ts:3-129`) sem antes implementar cadastro/fonte dinâmica de catálogo (ver `docs/ROADMAP.md`), pois `FormularioRecebimento.tsx:796-824` ficaria sem nenhuma opção de gás selecionável e impediria novos lançamentos.
     - **Passo 1 — Seed local em código**: esvaziar o array `INITIAL_RECEIPTS_DATA` (`src/data/constants.ts:227-481`, mantendo `export const INITIAL_RECEIPTS_DATA: GasReceipt[] = [];`).
     - **Passo 2 — Filtros legados (se aplicável)**: após confirmar que a coleção remota não possui documentos antigos, remover as checagens de ID/prefixo em `src/data/receiptsRepository.ts:74` e `src/context/GasReceiptContext.tsx:69`.
     - **Passo 3 — Troca ou limpeza da nuvem (Firestore)**:
       - Para ambiente novo isolado: substituir os campos de `firebase-applet-config.json` pelas credenciais do novo projeto Firebase e publicar `firestore.rules` revisadas.
       - Para limpar o projeto atual: excluir os documentos da coleção `/recebimentos` (e `/admins`, se houver) pelo Console Firebase ou script administrativo fora do app — lembrando que `GasReceiptContext.tsx:217` só sobrescreve o estado local quando `remoteList.length > 0`.
     - **Passo 4 — Limpeza do navegador (`localStorage` / `sessionStorage`)**: nos navegadores já utilizados, limpar as chaves `egsa_gas_receipts_v3`, `egsa_receipt_form_draft_v3`, `egsa_master_session_v1` e `egsa_access_mode_v1` (via DevTools > Application > Storage), caso contrário o app continuará exibindo o cache local antigo mesmo com a nuvem vazia.

---

## Itens não verificados

Os fluxos abaixo **não foram executados em runtime** durante o preparo deste handoff (apenas análise estática de código, `tsc --noEmit` e `vite build` foram executados):

- Conexão real com Firestore (`src/firebase.ts`), `onSnapshot`, gravação/atualização/exclusão na coleção `/recebimentos` e deploy/execução real de `firestore.rules`.
- Existência real de documentos com ID `'q5vJBQCKC4Tr40xDziCc'` ou prefixo `'egsa-rec-'` no Firestore remoto.
- Execução do servidor `node server.js` (`npm start`) e chamada real a `POST /api/ocr` com `GEMINI_API_KEY` válida (incluindo aceitação da string `'gemini-3.8-flash'` pelo SDK `@google/genai`).
- Acesso real à câmera do dispositivo (`getUserMedia`), aplicação de carimbo (`watermark.ts`) e alinhamento visual de `#formulario-data-horario` em dispositivos iOS/Android reais.
- Download e abertura de `.xlsx` (`exportExcel.ts`) e `.pdf` (`exportPdf.ts`, `exportIndividualPdf.ts`) em navegador/visualizador real.
- Requisição à API pública Open-Meteo (`weather.ts`) e comportamento de giroscópio (`WelcomeLanding.tsx`).

---

## Removido / reorganizado nesta preparação

- `metadata.json`: removido da raiz (manifesto exclusivo do ambiente de prototipagem anterior).
- `public/assets/aistudio/`: removidos arquivos extras de mídia/pacotes/capturas mantendo apenas `logo_6bc9fbd0.png`.
- `DESIGN.md` legado: substituído por `docs/DESIGN.md` regenerado a partir do CSS e componentes atuais (sem Project ID legado).
- Comentários de agente em `src/firebase.ts` e `vite.config.ts` removidos; `vite.config.ts` tornado condicional por `DISABLE_HMR` (habilitado por padrão); `package.json` ajustado para `framer-motion`, licença `UNLICENSED` e versão `0.1.0`.
- Banner de sucesso em `FormularioRecebimento.tsx` e unidade dinâmica via `getConvertedUnitLabel` em `exportIndividualPdf.ts` revisados anteriormente.
- Acesso ao `firebase/firestore` isolado em `src/data/receiptsRepository.ts` (`ReceiptsRepository`), mantendo `GasReceiptContext.tsx` compatível e validado por build/lint sem erro.
