# CLAUDE.md — Guia de Desenvolvimento

## Propósito
Aplicação web para registro operacional no pátio, conferência de conformidade, conversão de unidades e gestão de recebimentos de gases industriais da EGSA do Brasil.

## Stack
- Frontend: React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`)
- Estado e persistência: React Context + padrão Repository (`ReceiptsRepository`) sobre Firebase Firestore (`firebase` v13) com cache/fallback em `localStorage`
- Backend HTTP / OCR: Node.js + Express (`server.js`) servindo `dist/` e rota `POST /api/ocr` (`@google/genai`)
- UI / Visualização / Exportação: `lucide-react`, `recharts`, `react-window`, `framer-motion`, `gsap`, `jspdf`, `jspdf-autotable`, `xlsx-js-style`

## Comandos
- `npm install`: instala dependências
- `npm run dev`: sobe Vite na porta 3000 (`server.js` e `/api/ocr` não sobem com este comando)
- `npm run lint`: validação estática TypeScript (`tsc --noEmit`)
- `npm run build`: gera bundle de produção em `dist/`
- `npm start`: inicia `node server.js` servindo `dist/` e `POST /api/ocr` (usar `node --env-file=.env server.js` com arquivo `.env` local)

## Estrutura de pastas
- `src/components/`: telas, modais e componentes (`FormularioRecebimento`, `DashboardGerencial`, `TabelaAnalitica`, `Header`, `WelcomeLanding`, modais)
- `src/context/GasReceiptContext.tsx`: estado global, filtros, sessão client-side e orquestração via `useGasReceipts()`
- `src/data/receiptsRepository.ts`: interface `ReceiptsRepository` e implementação `firestoreReceiptsRepository`
- `src/data/constants.ts`: catálogo de gases (`GAS_CATALOG`), setores, unidades, funções de conversão e registros iniciais offline
- `src/data/masterUsers.ts`: contas de acesso client-side para o modo administrativo
- `src/types/index.ts`: tipos e interfaces de domínio
- `src/utils/`: exportações (`exportExcel.ts`, `exportPdf.ts`, `exportIndividualPdf.ts`), `watermark.ts`, `weather.ts`
- `src/firebase.ts`: inicialização Firebase (`app`, `db`, `testFirebaseConnection`)
- `server.js`: servidor Express e integração com `@google/genai` para OCR de Nota Fiscal
- `docs/`: documentação técnica, regras de negócio, contrato de dados, design e handoff
- `.claude/skills/`: instruções operacionais especializadas para alterações seguras

## Convenções
- **Idioma**: interface, domínio e comentários de negócio em `pt-BR`; código-fonte em TypeScript.
- **Acesso a dados**: toda comunicação com `firebase/firestore` deve ficar isolada em `src/data/receiptsRepository.ts`. Componentes consomem `useGasReceipts()`.
- **Tipos**: centralizados em `src/types/index.ts`.
- **Regras de conversão**: exclusivamente em `calculateConversion` e `getConvertedUnitLabel` (`src/data/constants.ts`).
- **Fonte única**: não duplicar regras nem listas de pendências neste arquivo; consultar os documentos em `docs/`.

## Documentação de referência
- Visão de produto e requisitos (PRD): `docs/PRD.md`
- Blueprint operacional, de governança e fases: `docs/BLUEPRINT.md`
- Arquitetura e fluxo OCR/dados: `docs/ARCHITECTURE.md`
- Regras de negócio e inconsistências: `docs/BUSINESS_RULES.md`
- Contrato de dados e mapeamento PT/EN do Firestore: `docs/DATA_CONTRACT.md`
- Decisão em aberto sobre banco de dados: `docs/adr/0001-banco-de-dados-em-aberto.md`
- Sistema visual e CSS crítico de pátio: `docs/DESIGN.md`
- Checklist de aceite derivado do código: `docs/ACCEPTANCE.md`
- Pontos de integração corporativa (Auth, Banco, SharePoint, ERP): `docs/INTEGRATIONS.md`
- Inventário de configurações e dados fora do código: `docs/DATA_INVENTORY.md`
- Proposta futura para catálogo de gases: `docs/ROADMAP.md`
- Pendências P0/P1/P2 e decisões de entrega: `docs/HANDOFF.md`

## NÃO FAZER
- **NÃO** expor `GEMINI_API_KEY` no frontend (nunca prefixar variáveis secretas com `VITE_`).
- **NÃO** remover os campos duplicados PT ou EN no payload de `src/data/receiptsRepository.ts` sem migrar documentos existentes.
- **NÃO** alterar regras de conversão em `calculateConversion` sem alinhamento com a EGSA.
- **NÃO** alterar a lógica de permissões em `firestore.rules` nem assumir segurança em produção sem autenticação server-side.
- **NÃO** commitar `.env`, credenciais reais, chaves de produção ou documentos fiscais reais.
