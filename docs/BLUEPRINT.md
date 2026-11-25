# Blueprint de Produto, Operação e Evolução — EGSA Controle de Recebimento de Gases

> **Objetivo deste Blueprint:** Servir como mapa orientador ponta a ponta para produto, operação de pátio, TI e desenvolvimento — conectando o fluxo físico na planta da EGSA, a experiência digital atual (`[visto no código]`), a arquitetura de transição e o plano de entrega em fases.
>
> **Links canônicos:**
> - Requisitos e escopo de produto: `docs/PRD.md`
> - Arquitetura atual de código: `docs/ARCHITECTURE.md`
> - Regras e inconsistências observadas: `docs/BUSINESS_RULES.md`
> - Contrato de dados e repositório: `docs/DATA_CONTRACT.md`
> - Integrações corporativas: `docs/INTEGRATIONS.md`
> - Pendências priorizadas: `docs/HANDOFF.md`

---

## 1. Service Blueprint (Jornada Física + Digital Ponta a Ponta)

Este blueprint mapeia a interação entre atores físicos no pátio, interface do sistema, processamento interno e sistemas de suporte.

| Etapa do ciclo | 1. Chegada & Inspeção Física | 2. Registro & Evidência no App | 3. Persistência & Confirmação | 4. Auditoria & Gestão | 5. Fechamento & Documentação |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Ações do Usuário / Pátio** | Motorista entrega cilindros/cestas e NF física. Conferente inspeciona quantidade, lacres/embalagens e setor destino. | Conferente abre modo Pátio, ajusta data/hora/NF, anexa foto da NF (OCR opcional), escolhe gás, informa quantidade/setor/responsável, marca tríade e tira foto da carga. | Conferente toca em `"Salvar Recebimento"`, acompanha animação de confirmação (`2.6s`) e escolhe `"Novo Recebimento"` ou `"Ver no Dashboard"`. | Gestor/Almoxarifado faz login, filtra por período/fornecedor/setor/status, analisa KPIs/tendência e inspeciona registros na Tabela ou Espelho. | Gestor retifica registro divergente/pendente (`EditReceiptModal`), gera Ficha Individual PDF para assinatura ou exporta Excel/PDF gerencial. |
| **Frontstage (UI)** | `WelcomeLanding` → seleção de acesso (`patio` ou `master`). | `FormularioRecebimento` + `CameraCaptureModal` (`#formulario-data-horario`, chips de lote, badge de conformidade). | `SaveSuccessAnimationModal` + reset automático de campos sensíveis à duplicidade + Toast de status. | `DashboardGerencial` (Grade / 3D `CardSwap`, `LineChart`) + `TabelaAnalitica` (`react-window`) + `ReceiptDetailModal`. | `EditReceiptModal`, `DeleteConfirmModal`, `PhotoModal`, botões Excel/PDF no `Header`, `DashboardGerencial` e `TabelaAnalitica`. |
| **Backstage (Lógica & APIs)** | Restrição de rotas no cliente (`App.tsx`, `MasterRestrictedView`). | `calculateConversion`, `calculateOverallStatus`, `applyWatermark` (Canvas 1280px), `POST /api/ocr` (`server.js` → Gemini) com fallback regex no nome do arquivo. | Atualização otimista em `GasReceiptContext` → `ReceiptsRepository.create` → `firestoreReceiptsRepository` + backup `localStorage`. | Agregação memoizada de métricas e filtragem reativa em `GasReceiptContext` + consulta climática em `weather.ts` (Open-Meteo). | `ReceiptsRepository.update`/`remove`, geração client-side de `.xlsx` (`xlsx-js-style`) e `.pdf` (`jspdf`). |
| **Infraestrutura & Suporte Atual (`visto no código`)** | Contas locais em `src/data/masterUsers.ts`; pátio sem login. | Rascunho contínuo em `localStorage['egsa_receipt_form_draft_v3']`. | Firestore (`/recebimentos`) + `localStorage['egsa_gas_receipts_v3']` (anexos base64 inline). | Assinatura `onSnapshot` em tempo real quando online; modo `'Local'` se offline. | Download local no navegador; assinatura física coletada em papel após impressão da Ficha PDF. |
| **Evolução Alvo (`em aberto`)** | Login corporativo (SSO) com papéis e autoria auditável. | Validação de MIME/auth no OCR + governança LGPD; upload de anexos para Storage/SharePoint. | Banco corporativo definitivo (`ADR 0001`) + fila de ressincronização offline real. | Alertas automáticos de divergência e workflow de tratativa com fornecedor. | Envio direto para ERP corporativo e arquivamento automático no SharePoint. |

---

## 2. Arquitetura de Evolução (Desacoplamento Atual → Alvo Corporativo)

O código já está estruturado para permitir a troca gradual dos adaptadores externos sem reescrever a interface nem as regras de conversão:

```text
+-----------------------------------------------------------------------+
|  CAMADA DE EXPERIÊNCIA (React 19 + Tailwind v4)                       |
|  WelcomeLanding | FormularioRecebimento | DashboardGerencial | Tabela |
+-----------------------------------+-----------------------------------+
                                    | consome useGasReceipts()
                                    v
+-----------------------------------------------------------------------+
|  ORQUESTRAÇÃO E REGRAS DE DOMÍNIO                                     |
|  GasReceiptContext.tsx  |  constants.ts (Conversão & Conformidade)    |
+-------+-------------------+-------------------+-------------------+---+
        |                   |                   |                   |
        v                   v                   v                   v
  [Porta Dados]       [Porta Auth]       [Porta Arquivos]     [Porta Catálogo/ERP]
ReceiptsRepository   (Hoje inline no     (Hoje uploadPhoto    (Hoje estático em
 (src/data/           Context +           retorna base64       constants.ts;
  receiptsRepository) masterUsers.ts)     no documento)        proposta ROADMAP.md)
        |                   |                   |                   |
        +-------------------+-------------------+-------------------+
                            |
        +-------------------+-------------------+
        |                                       |
        v                                       v
[ADAPTADOR ATUAL — PROTÓTIPO]           [ADAPTADOR ALVO — CORPORATIVO]
- Firestore (PT/EN) + localStorage      - Banco Corporativo ou Firebase c/ Auth
- Login client-side (masterUsers.ts)    - SSO Corporativo (Entra ID / OIDC / Auth)
- Base64 inline no documento            - SharePoint / Blob Storage dedicado
- server.js -> POST /api/ocr (Gemini)   - /api/ocr autenticado + rate limit + ERP API
```

---

## 3. Governança Operacional e Matriz de Responsabilidades (`[validar com a EGSA]`)

Para que o sistema deixe de ser um protótipo e opere com segurança em produção, recomenda-se validar a matriz abaixo entre as áreas da EGSA:

| Processo de governança | Operação / Pátio | Qualidade / Almoxarifado | Compras | TI / Segurança | Engenharia / Dev |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Execução do registro e foto no recebimento | **R** | I | I | — | — |
| Validação de divergências e pendências | C | **A / R** | C | — | — |
| Aprovação do catálogo oficial, setores e fatores de conversão | C | **A** | **R** | I | I (Fase 1–2) |
| Gestão de usuários, papéis e revogação de acesso | I | C | — | **A / R** | C |
| Decisão de banco definitivo, retenção e política de OCR/IA | I | C | I | **A** | **R** |
| Manutenção, deploy, monitoramento e correção de inconsistências | I | C | — | C | **R** |

*(Legenda: **R** = Responsável por executar; **A** = Aprovador final; **C** = Consultado; **I** = Informado. Matriz proposta para validação com a EGSA.)*

---

## 4. Plano de Entrega por Fases (Roadmap Técnico e de Negócio)

### Fase 0 — Baseline Atual (Entregue neste Handoff)
- Protótipo funcional validado visual e operacionalmente (`FormularioRecebimento`, `DashboardGerencial`, `TabelaAnalitica`, exportações, animação pós-envio).
- Separação do acesso ao Firestore via interface `ReceiptsRepository` (`src/data/receiptsRepository.ts`).
- Documentação completa (`CLAUDE.md`, `docs/*`) e skills especializadas (`.claude/skills/`).

### Fase 1 — Endurecimento de Segurança e Correções de Confiabilidade (Pré-Produção)
*Foco: eliminar riscos **P0** e inconsistências visíveis ao usuário sem alterar o desenho validado.*
1. **Identidade e Acesso:** substituir login client-side (`src/data/masterUsers.ts`) por provedor corporativo ou Firebase Auth; implementar autoria nos registros (`criadoPorEmail` / `criadoPorUid`); fechar `firestore.rules` (ou mover acesso ao backend).
2. **Proteção de `/api/ocr`:** exigir autenticação por token, rate limit, allowlist estrita de `mimeType` (`application/pdf`, `image/jpeg`, `image/png`, `image/webp`) e obter aprovação de compliance da TI para uso da API externa Gemini (ou definir alternativa interna).
3. **Storage de Anexos:** implementar `uploadPhoto` e upload de anexo de NF fora do documento JSON (Storage corporativo, Firebase Storage ou SharePoint), evitando falha silenciosa por limite de 1 MiB.
4. **Correções pontuais de consistência (`docs/BUSINESS_RULES.md` §8):**
   - Aplicar `applyWatermark` também na substituição de foto em `EditReceiptModal.tsx`;
   - Unificar limites de tamanho de foto e NF entre criação e edição;
   - Tratar exibição de unidade em totais mistos (não rotular `Kg`/`L`/`un.` como `'m³'`);
   - Substituir `window.alert` por `showToast`;
   - Configurar proxy `/api` no dev local e feedback explícito caso OCR falhe;
   - Parametrizar `model` de OCR e carregamento de `.env` (`dotenv` ou `--env-file`).

### Fase 2 — Governança de Dados, Auditoria e Catálogo Dinâmico
*Foco: sustentabilidade operacional sem depender de alteração de código para cadastros.*
1. **Decisão e Migração de Persistência (`ADR 0001`):** consolidar banco escolhido e eliminar duplicação PT/EN mediante migração dos dados legados; remover filtro `'q5vJBQCKC4Tr40xDziCc'` e `'egsa-rec-'` após verificação no banco; revisar comportamento quando coleção remota está vazia (`GasReceiptContext.tsx:217`).
2. **Trilha de Auditoria:** registrar histórico de criação, edição e exclusão (ou soft-delete para registros fiscais).
3. **Catálogo Dinâmico de Gases (`docs/ROADMAP.md`):** CRUD administrativo e importação em lote com preservação de snapshot histórico nos recebimentos antigos.
4. **Completude de Filtros & Consistência:** expor controles de `gasType` e `quantityCheck` (já previstos em `FilterState`), alinhar fontes (`Plus Jakarta Sans` vs `Inter` e ordem de `@import` CSS), e revisar cálculos não exibidos no `DashboardGerencial`.

### Fase 3 — Integrações Corporativas e Resiliência em Pátio
*Foco: eliminar digitação dupla entre pátio, almoxarifado e sistemas corporativos.*
1. **Integração ERP:** sincronização de catálogo/fornecedores/pedidos de compra e envio automático (ou após aprovação) dos recebimentos conferidos (`docs/INTEGRATIONS.md`).
2. **Integração SharePoint:** organização automática de fotos carimbadas, PDFs de NF e fichas assinadas por estrutura de pastas corporativa.
3. **Offline-First Real:** fila local persistente de sincronização com indicador de pendências de upload e retry automático quando o dispositivo no pátio recuperar sinal.

---

## 5. Critérios de Prontidão para Go-Live (Checklist Multi-disciplinar)

Antes de liberar o sistema para operação oficial em produção na planta, todas as frentes abaixo devem estar marcadas como concluídas:

- **Negócio & Operação (EGSA):**
  - [ ] Catálogo de gases, setores, unidades e exceções de fator (`calculateConversion`) validados formalmente pela EGSA.
  - [ ] Regra de início da tríade (`'Conforme'` por padrão vs seleção obrigatória) e fluxo de tratativa de divergências definidos.
  - [ ] Checklist funcional (`docs/ACCEPTANCE.md`) testado em dispositivo móvel real usado no pátio (câmera, galeria, iOS/Android, impressão/download de PDF e Excel).
- **Segurança & TI:**
  - [ ] Autenticação corporativa ativa (sem credenciais hardcoded no bundle).
  - [ ] Permissões de banco/API validadas no servidor (`firestore.rules` ou backend corporativo sem `allow read/write` aberto indevidamente).
  - [ ] Rota `/api/ocr` autenticada, com allowlist de MIME, rate limit e aprovação formal de compliance para envio de NFs.
  - [ ] Repositório mantido privado/restrito e variáveis de ambiente secretas gerenciadas apenas no servidor.
- **Dados & Continuidade:**
  - [ ] Decisão do `ADR 0001` registrada, política de backup/retenção definida e limpeza dos registros sintéticos de demonstração executada conforme `docs/HANDOFF.md`.
  - [ ] Armazenamento externo para fotos e PDFs validado (sem risco de limite por documento).
- **Observabilidade & Suporte:**
  - [ ] Logs estruturados no servidor (`server.js` ou API corporativa), monitoramento de erros no cliente e canal definido para suporte ao pátio.
