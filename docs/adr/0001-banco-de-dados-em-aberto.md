# ADR 0001 — Banco de dados definitivo em aberto

- **Status:** Em aberto (sem decisão definida)
- **Data:** 2026-11-24

## Contexto

O protótipo validado utiliza Firebase Firestore (`src/firebase.ts` e `src/data/receiptsRepository.ts`) combinado com cache local em `localStorage` (`src/context/GasReceiptContext.tsx`). Para isolar a camada de UI dessa escolha, todo acesso ao `firebase/firestore` foi concentrado na interface `ReceiptsRepository` (`src/data/receiptsRepository.ts:5-15`).

No ambiente corporativo futuro existem demandas previstas para banco de dados corporativo, SharePoint, ERP e autenticação corporativa (ver `docs/INTEGRATIONS.md`), mas o destino definitivo da persistência ainda não foi definido pela engenharia e TI.

## Opções em consideração

### Opção A — Manter Firebase Firestore como banco principal
- **Impacto técnico:** exige implementar Firebase Auth em `src/firebase.ts`, revisar `firestore.rules` (hoje com leitura/escrita aberta em `/recebimentos` e placeholder em `isMasterAdmin`), mover imagens/PDFs base64 para Storage e decidir migração do schema duplicado PT/EN.
- **Prós:** menor esforço incremental sobre a implementação atual de `firestoreReceiptsRepository`; tempo real (`onSnapshot`) já operacional no código.
- **Contras:** dados ficam em nuvem Google fora do banco relacional/corporativo padrão da empresa, dependendo de aprovação de TI/segurança.

### Opção B — Migrar para banco corporativo (SQL / API REST interna / listas corporativas)
- **Impacto técnico:** implementar nova classe/objeto atendendo `ReceiptsRepository` comunicando com backend próprio (ex.: extensão de `server.js` ou API corporativa) com schema único normalizado e armazenamento dedicado para anexos binários.
- **Prós:** centralização na infraestrutura corporativa, aderência nativa a ERP/BI/autenticação corporativa e fim da limitação de 1 MiB por documento para anexos base64.
- **Contras:** requer criação de backend persistente, camada de autenticação server-side e estratégia de atualização em tempo real (polling, SSE ou WebSocket) caso exigido pela operação.

### Opção C — Arquitetura híbrida (backend corporativo + espelhamento/cache)
- **Impacto técnico:** persistência transacional no backend corporativo com eventual publicação/sincronização para relatórios ou SharePoint.
- **Prós:** compatível com integrações graduais de ERP/SharePoint.
- **Contras:** maior complexidade operacional, controle de consistência e tratamento de falhas parciais.

## Critérios de decisão

1. Política de TI e conformidade sobre armazenamento de dados operacionais e notas fiscais em nuvem pública vs infraestrutura interna.
2. Necessidade ou não de atualização em tempo real entre pátio e painel gerencial.
3. Volume esperado de evidências fotográficas e PDFs de NF (armazenamento binário/blob).
4. Forma de autenticação corporativa adotada (SSO/AD/Entra ID/etc.) e autorização por papel.
5. Integração planejada com ERP e SharePoint (batch, webhook ou transacional).

## Próximos passos antes de decidir

Definir com a equipe de TI da EGSA a infraestrutura aprovada e responder às perguntas de `docs/INTEGRATIONS.md`. Nenhuma opção é recomendada neste documento.
