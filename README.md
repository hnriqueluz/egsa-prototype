# EGSA do Brasil — Controle de Recebimento de Gases

Aplicação web (SPA) para registro de recebimentos de gases industriais no pátio, conferência de conformidade, conversão de unidades e análise gerencial com exportação para Excel e PDF.

## Pré-requisitos

- Node.js 20+ e npm
- Variáveis de ambiente descritas em `.env.example`
- Configuração Firebase em `firebase-applet-config.json` (opcional para operação em modo offline via `localStorage`)

## Execução local

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie o modelo de variáveis de ambiente quando utilizar OCR ou servidor Node:
   ```bash
   cp .env.example .env
   ```
3. Inicie o ambiente de desenvolvimento (porta `3000`):
   ```bash
   npm run dev
   ```

> Observação: `npm run dev` executa apenas o Vite. Para servir o endpoint `POST /api/ocr` em `server.js`, gere o build e inicie o servidor Express com as variáveis carregadas.

## Scripts disponíveis

- `npm run dev` — servidor de desenvolvimento Vite (porta `3000`, host `0.0.0.0`).
- `npm run lint` — verificação de tipos TypeScript (`tsc --noEmit`).
- `npm run build` — build de produção em `dist/`.
- `npm start` — inicia `node server.js` (para carregar `.env` local em Node 20+, execute `node --env-file=.env server.js`).
- `npm run clean` — remove o diretório `dist/`.

## Acesso administrativo local

O acesso às visões gerenciais (**Dashboard** e **Tabela**), edição, exclusão e exportações é controlado atualmente de forma client-side pelas contas cadastradas em `src/data/masterUsers.ts` (sem integração com provedor de identidade). Detalhes sobre os riscos e próximos passos estão em `docs/HANDOFF.md` e `docs/INTEGRATIONS.md`.

## Documentação do projeto

- `CLAUDE.md` — guia rápido de arquitetura, comandos, convenções e restrições.
- `docs/PRD.md` — requisitos de produto, personas, métricas e escopo funcional/não funcional.
- `docs/BLUEPRINT.md` — service blueprint ponta a ponta, governança e plano de entrega em fases.
- `docs/HANDOFF.md` — pendências priorizadas (P0/P1/P2), itens não verificados e decisões pendentes.
- `docs/ARCHITECTURE.md` — camadas, fluxos de dados, OCR e exportações.
- `docs/BUSINESS_RULES.md` — regras extraídas do código e possíveis inconsistências.
- `docs/DATA_CONTRACT.md` — entidades, contrato de repositório e mapeamento Firestore.
- `docs/DESIGN.md` — tokens, tipografia, componentes e regras de CSS.
- `docs/ACCEPTANCE.md` — checklist funcional derivado do código.
- `docs/INTEGRATIONS.md` — mapeamento para futuras integrações corporativas.
- `docs/DATA_INVENTORY.md` — inventário de configurações e armazenamento.
- `docs/ROADMAP.md` — proposta em aberto para gerenciamento de catálogo de gases.
- `docs/adr/0001-banco-de-dados-em-aberto.md` — ADR sobre persistência definitiva.

## Licença

Software proprietário. Todos os direitos reservados — EGSA do Brasil. Consulte o arquivo `LICENSE`.
