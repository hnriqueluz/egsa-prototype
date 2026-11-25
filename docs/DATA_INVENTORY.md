# Inventário de Dados e Configurações

Este inventário aponta **apenas localização e categoria** dos pontos do repositório que contêm credenciais de configuração, contas locais, catálogo ou dados de seed/demonstração. Nenhum valor sensível ou credencial é reproduzido neste documento.

---

## 1. No repositório (`visto no código`)

| Arquivo | Linha(s) | Categoria | Observação |
| :--- | :--- | :--- | :--- |
| `firebase-applet-config.json` | `1–12` | Configuração de cliente Firebase | Contém identificadores de projeto, aplicativo, banco nomeado, storage, remetente, OAuth Client ID e `apiKey` pública do cliente Firebase |
| `src/data/masterUsers.ts` | `9–28` | Credenciais locais hardcoded (client-side) | Array `MASTER_ACCOUNTS` com contas fictícias de demonstração em texto claro (usuário, senha, nome e papel) embutidas no bundle |
| `src/data/constants.ts` | `3–129` | Catálogo mestre de domínio (`GAS_CATALOG`) | 15 itens de gases com códigos (`GAS-001` a `GAS-015`), descrições, fornecedores homologados e unidades padrão |
| `src/data/constants.ts` | `227–481` | Dados iniciais / seed (`INITIAL_RECEIPTS_DATA`) | 11 registros sintéticos de recebimento usados quando não há cache local nem lista remota carregada |
| `firestore.rules` | `14–20` | Placeholder de administrador nas regras | Lista de e-mails de administrador com placeholder genérico e comentário `TODO` |
| `.env.example` | `1–8` | Modelo de variáveis de ambiente | Declara nomes das variáveis (`GEMINI_API_KEY`, `PORT`, `DISABLE_HMR`) sem segredos |
| `server.js` | `11, 40` | Consumo de variáveis de ambiente | Lê `process.env.PORT` e `process.env.GEMINI_API_KEY` exclusivamente no backend Node |
| `src/utils/weather.ts` | `26–28, 41–43, 64–67` | Coordenadas geográficas de fallback | Latitude/longitude e cidade padrão de planta industrial utilizadas quando geolocalização do navegador falha ou é negada |
| `src/data/receiptsRepository.ts` | `73–74` | Identificador legado em filtro | ID de documento legado ignorado na leitura da coleção Firestore |
| `src/context/GasReceiptContext.tsx` | `69` | Identificador e prefixo legados em filtro | Mesmos identificador e prefixo de ID ignorados ao hidratar cache do `localStorage` |

---

## 2. Fora do repositório (`não verificado`)

Os dados abaixo existem apenas em tempo de execução no navegador, no banco remoto ou em serviços externos e **não foram inspecionados diretamente**:

1. **Banco Firebase Firestore (projeto referenciado em `firebase-applet-config.json`)**
   - Coleção `/recebimentos/{recebimentoId}`: registros de recebimento de gases, incluindo eventuais evidências fotográficas (`fotoUrl` / `photoDataUrl`) e anexos de NF (`anexoNfUrl` / `invoiceAttachmentUrl`) em Data URL base64, além de metadados operacionais e possível documento legado citado no filtro do repositório.
   - Coleção `/admins/{userId}`: documentos de administradores master previstos por `firebase-blueprint.json:105-143` e `firestore.rules:58-60`.
   - Documento `/test/connection`: verificado em `src/firebase.ts:12` para teste de conectividade.
2. **Armazenamento do navegador (`localStorage` e `sessionStorage`)**
   - `localStorage['egsa_gas_receipts_v3']`: cópia local em JSON de todos os recebimentos (incluindo Data URLs de fotos e PDFs de NF).
   - `localStorage['egsa_receipt_form_draft_v3']`: rascunho automático do formulário em preenchimento (incluindo anexos/foto antes do envio).
   - `localStorage['egsa_master_session_v1']` e `sessionStorage['egsa_master_session_v1']`: objeto `MasterUser` da sessão autenticada atual.
   - `localStorage['egsa_access_mode_v1']`: último modo selecionado (`'welcome' | 'patio' | 'master'`).
   - `localStorage['egsa_theme_preference']`: preferência lida no script inline de `index.html:21` (não há seletor de tema ativo nos componentes React).
3. **API externa Gemini (`POST /api/ocr` em `server.js:54-68`)**
   - Recebe em memória arquivos de Nota Fiscal (imagem ou PDF em base64) enviados pelos usuários e os transmite à API externa Google Gemini para extração do número da NF.
4. **API externa Open-Meteo (`src/utils/weather.ts:48`)**
   - Recebe coordenadas de geolocalização do navegador (quando autorizada pelo usuário) ou coordenadas padrão de fallback para consulta meteorológica.
