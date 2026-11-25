# Mapa de Futuras Integrações Corporativas

Este documento mapeia **apenas os pontos reais de acoplamento existentes no código atual** e as perguntas técnicas em aberto para futuras integrações (sem implementá-las nesta etapa e sem inventar APIs externas).

---

## 1. Autenticação corporativa (SSO / Diretório / Identidade)

- **Onde pluga no código atual**:
  - `src/context/GasReceiptContext.tsx:91-199`: estado `currentMasterUser`, `loginMaster`, `logoutMaster` e armazenamento em `localStorage`/`sessionStorage` (`egsa_master_session_v1`).
  - `src/data/masterUsers.ts`: lista local estática `MASTER_ACCOUNTS` com usuários/senhas em texto claro.
  - `src/components/MasterLoginModal.tsx:23-41`: captura credenciais e chama `loginMaster`.
  - `src/firebase.ts`: não exporta `auth` nem configura provedor de autenticação.
  - `server.js:24`: rota `POST /api/ocr` não valida token de sessão.
- **Comportamento atual**: validação puramente no navegador contra array estático, concedendo papel único `'master'` e sem emissão de token para Firestore ou `/api/ocr`.
- **Perguntas abertas para TI / EGSA**:
  1. Qual provedor corporativo será adotado (Entra ID / OIDC, Google Workspace, Firebase Auth corporativo ou login interno)?
  2. Operadores de pátio continuarão sem login ou passarão a se autenticar individualmente para preencher autoria (`criadoPorEmail` / `criadoPorUid` previstos em `firebase-blueprint.json:76-83`)?
  3. Quais grupos/papéis existirão além de operador de pátio e administrador master (ex.: leitura gerencial sem permissão de exclusão)?
  4. Como `POST /api/ocr` validará o token da sessão do usuário?

---

## 2. Banco de dados corporativo

- **Onde pluga no código atual**:
  - `src/data/receiptsRepository.ts`: interface `ReceiptsRepository` (`subscribe`, `create`, `update`, `remove`, `uploadPhoto`, `checkConnection`) e implementação atual `firestoreReceiptsRepository`.
  - `src/context/GasReceiptContext.tsx:58-61`: recebe `repository?: ReceiptsRepository` por parâmetro, desacoplado de chamadas diretas ao SDK Firebase.
  - `src/firebase.ts` e `firebase-applet-config.json`: configuração da instância Firestore atual.
- **Comportamento atual**: persistência em nuvem via Firestore com campos duplicados PT/EN e anexos base64 inline no documento, além de cache local em `localStorage`. Decisão em aberto registrada em `docs/adr/0001-banco-de-dados-em-aberto.md`.
- **Perguntas abertas para TI / EGSA**:
  1. Qual banco/API corporativa receberá os recebimentos (PostgreSQL/SQL Server via API REST, serviço interno ou manutenção de Firebase)?
  2. Anexos binários (fotos carimbadas e PDFs de NF) irão para blob/storage corporativo, SharePoint ou tabela dedicada?
  3. O painel gerencial exige atualização em tempo real (`subscribe`/WebSocket/SSE) ou polling sob demanda?
  4. Os dados atualmente gravados no Firestore precisam ser migrados ou haverá corte limpo?

---

## 3. SharePoint (arquivos, evidências ou relatórios)

- **Onde pluga no código atual**:
  - Armazenamento de foto e anexo NF: `ReceiptsRepository.uploadPhoto` (`src/data/receiptsRepository.ts:13, 238-241`), hoje retornando o Data URL base64 sem upload externo.
  - Captura/anexo no cliente: `FormularioRecebimento.tsx:216-270`, `CameraCaptureModal.tsx:98-151`, `EditReceiptModal.tsx:124-162`.
  - Geração de relatórios sob demanda: `src/utils/exportExcel.ts`, `src/utils/exportPdf.ts`, `src/utils/exportIndividualPdf.ts` (hoje apenas download local no navegador).
- **Comportamento atual**: não há nenhuma integração com Microsoft Graph / SharePoint; imagens e PDFs ficam como Data URLs base64 no registro.
- **Perguntas abertas para TI / EGSA**:
  1. O SharePoint armazenará apenas arquivos (fotos de pátio, PDFs de NF, fichas exportadas) ou também listas estruturadas?
  2. Qual estrutura de bibliotecas/pastas e convenção de nomenclatura será exigida (ex.: por ano/mês/fornecedor/NF)?
  3. O envio será feito pelo navegador com OAuth corporativo (MSAL/Graph) ou por backend em `server.js` via conta de serviço?

---

## 4. ERP corporativo (códigos de gás, fornecedores e lançamento de entrada)

- **Onde pluga no código atual**:
  - `src/data/constants.ts:3-151`: catálogo estático `GAS_CATALOG`, `SECTORS`, `UNITS` e tipos em `src/types/index.ts:1-29`.
  - `FormularioRecebimento.tsx:340-364` e `ReceiptsRepository.create`: criação do registro de recebimento sem disparo de integração externa.
  - `src/utils/exportExcel.ts:448-504`: aba secundária exportando `GAS_CATALOG`.
- **Comportamento atual**: nenhuma chamada a ERP; códigos `GAS-001`..`GAS-015` atuais são códigos sequenciais estáticos definidos no arquivo `constants.ts` (proposta futura de catálogo dinâmico documentada em `docs/ROADMAP.md`).
- **Perguntas abertas para TI / EGSA**:
  1. Qual ERP está em uso e qual direção da integração (leitura de catálogo/fornecedores/pedidos de compra do ERP para o app, envio de recebimentos do app para o ERP, ou ambos)?
  2. Qual campo é a chave oficial de item no ERP (`code` do item, pedido de compra, NF-e ou lote)?
  3. A conferência divergente (`overallStatus === 'divergencia'`) deve bloquear envio automático ao ERP ou disparar fluxo de aprovação?

---

## 5. Governança de dados no OCR externo (`POST /api/ocr`)

- **Ponto de atenção**: `server.js:54-68` envia o arquivo anexado da Nota Fiscal (imagem ou PDF em base64) diretamente para a API externa do Google Gemini (`@google/genai`) utilizando `GEMINI_API_KEY`.
- **Impacto corporativo**: documentos fiscais podem conter CNPJ, razão social, valores e dados logísticos reais; o envio desses arquivos a um serviço externo de IA deve ser **explicitamente aprovado pela TI e área de segurança da informação da EGSA** antes do uso em produção (ou substituído por motor OCR interno caso exigido por compliance).
