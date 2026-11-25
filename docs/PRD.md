# PRD — Sistema de Controle e Gestão de Recebimento de Gases (EGSA do Brasil)

> **Natureza deste documento:** Documento de Requisitos de Produto (PRD) construído a partir do protótipo validado em código e do contexto de transição corporativa.
> - Comportamentos já existentes estão marcados como **`[visto no código]`**.
> - Regras de negócio, metas e fluxos organizacionais dependentes de confirmação estão marcados como **`[validar com a EGSA]`** ou **`[em aberto]`**.

---

## 1. Visão do produto e problema de negócio

### Contexto operacional
A EGSA do Brasil recebe continuamente gases industriais (cilindros, cestas, granel/líquido e GLP) de fornecedores homologados para abastecer múltiplos setores fabris. No recebimento em pátio, a operação lida simultaneamente com:
- Conferência física sob condições de campo (celular/tablet em pátio industrial, frequentemente com uma mão e conectividade variável);
- Unidades comerciais distintas na entrega (`Cilindros`, `Cesta`, `m³`, `Kg`, `Litros`, `Unidades`, `Tonelada`) que exigem conversão matemática padronizada com exceções específicas de produto;
- Conferência fiscal (Nota Fiscal) e verificação de integridade física de embalagens/lacres;
- Necessidade de evidência fotográfica rastreável com data/hora e registro formal para auditoria de qualidade, compras e faturamento.

### Proposta de valor
Centralizar o ciclo completo do recebimento de gases — da entrada no pátio à análise gerencial e emissão de relatórios — em uma aplicação web responsiva que:
1. Padroniza a coleta de dados no pátio com validação imediata e prevenção de envios duplicados;
2. Automatiza a conversão de quantidades e o cálculo de conformidade sem planilhas manuais paralelas;
3. Preserva evidência fotográfica carimbada e documento da Nota Fiscal vinculados ao lançamento;
4. Entrega visibilidade analítica em tempo real e exportações prontas para auditoria e assinatura física.

---

## 2. Objetivos e métricas de sucesso (`[validar com a EGSA]`)

Os indicadores abaixo orientam a evolução pós-protótipo; as metas numéricas devem ser definidas em conjunto com Operação, Qualidade e Compras da EGSA:

| Objetivo de negócio | Indicador sugerido (KPI) | Estado atual no protótipo |
| :--- | :--- | :--- |
| Agilidade e adoção no pátio | Tempo médio de preenchimento e envio de um recebimento no celular | Não instrumentado (`[não verificado]`) |
| Rastreabilidade documental | % de recebimentos com NF informada/anexada e foto carimbada | Visível por registro na tabela e Excel (`[visto no código]`) |
| Precisão volumétrica | Zero divergências de cálculo entre unidade entregue e convertida | Motor centralizado em `calculateConversion` (`[visto no código]`) |
| Gestão de qualidade e SLA | Taxa de recebimentos 100% conformes por fornecedor e tempo de resolução de pendências/divergências | Taxa de aprovação exibida no Dashboard (`[visto no código]`); workflow de resolução `[em aberto]` |
| Confiabilidade em campo | % de lançamentos persistidos em banco sem perda por oscilação de rede | Fallback local em `localStorage` sem fila automática de retry (`[visto no código]`) |

---

## 3. Personas e papéis de usuário

### 3.1. Operador / Conferente de Pátio
- **Contexto:** Recebe o caminhão no pátio, confere cilindros/cestas, verifica Nota Fiscal e fotografa a carga usando celular ou tablet.
- **Dores atuais:** Telas pequenas no mobile, digitação longa de códigos/NFs, risco de reenviar o mesmo recebimento duas vezes e oscilação de sinal no pátio.
- **Necessidades:** Fluxo direto (`[visto no código]`: modo pátio sem etapas extras), campos alinhados e fáceis de tocar, atalhos `"Hoje"`/`"Agora"`, lotes rápidos, leitura OCR de NF, carimbo automático na foto e confirmação clara de salvamento.
- **Ponto em aberto:** Confirmar se permanecerá sem login individual ou se passará a autenticar para registrar autoria (`[validar com a EGSA]`).

### 3.2. Gestor / Almoxarifado / Qualidade / Compras
- **Contexto:** Acompanha entradas diárias, audita divergências de quantidade/embalagem/NF, retifica lançamentos quando necessário e consolida relatórios para fechamento e cobrança de fornecedores.
- **Necessidades:** Painel gerencial com filtros dinâmicos (`[visto no código]`), visualização da tabela completa com ordenação, edição e exclusão controlada de registros, fichas individuais em PDF para assinatura e exportação Excel/PDF.
- **Ponto em aberto:** Avaliar necessidade de segregação de papéis (ex.: consulta/exportação vs permissão de editar/excluir registros auditados) (`[validar com a EGSA]`).

### 3.3. Motorista / Transportador (ator físico externo)
- **Contexto:** Realiza a entrega física no pátio e assina a ficha impressa quando aplicável.
- **Relação com o sistema:** Consta no campo de assinatura física da Ficha Individual PDF (`exportIndividualPdf.ts:183-186` `[visto no código]`).

### 3.4. TI / Segurança da Informação / Compliance EGSA
- **Contexto:** Responsável por aprovar infraestrutura, identidade corporativa, armazenamento de documentos fiscais e integração com sistemas internos.
- **Necessidades:** Eliminação de credenciais hardcoded, autenticação corporativa, regras restritas de acesso, governança sobre envio de NFs para serviços externos de IA (OCR) e definição do banco/storage definitivo (`docs/INTEGRATIONS.md`, `docs/HANDOFF.md`).

---

## 4. Escopo funcional

### 4.1. Capacidades já entregues no protótipo (`[visto no código]`)

As regras detalhadas de cada item estão centralizadas em `docs/BUSINESS_RULES.md` e verificáveis via `docs/ACCEPTANCE.md`:

1. **Entrada e controle de acesso por modo (`WelcomeLanding`, `Header`, `MasterLoginModal`)**
   - Seleção entre modo Pátio (formulário direto) e área gerencial protegida por login na interface (`Dashboard` e `Tabela`).
2. **Registro de Recebimento no Pátio (`FormularioRecebimento`)**
   - Data e horário com atalhos `"Hoje"`/`"Agora"` e normalização CSS para mobile/iOS (`#formulario-data-horario`);
   - Nota Fiscal opcional com anexo (PDF/imagem até 5 MB) e acionamento automático de OCR (`POST /api/ocr`) com fallback por regex no nome do arquivo;
   - Seleção de gás em `GAS_CATALOG` (15 itens agrupados por 3 fornecedores homologados), preenchimento automático da unidade padrão e exibição somente leitura do fornecedor;
   - Steppers `+/-` e chips rápidos de lote (`1, 2, 4, 6, 8, 12, 16`) com cálculo reativo de fator e quantidade convertida;
   - Seleção de setor de destino (`SECTORS`) e nome do responsável;
   - Tríade de conferência física e fiscal (Quantidade, Embalagens, Documentação) calculando status geral automaticamente;
   - Captura de foto pela câmera (`CameraCaptureModal`) ou galeria com aplicação automática de carimbo institucional (`applyWatermark`);
   - Rascunho contínuo em `localStorage`, envio otimista, modal animado de confirmação (`SaveSuccessAnimationModal`) e limpeza pós-envio preservando contexto do turno (data, hora, setor, responsável).
3. **Painel Gerencial (`DashboardGerencial`)**
   - Saudação contextual, relógio ao vivo, widget de clima (`weather.ts`), indicadores em Modo Grade ou Modo 3D (`CardSwap`), modal de detalhamento por KPI, filtros em tempo real, gráfico de tendência (`recharts`), distribuição por fornecedor e lista recente.
4. **Tabela Analítica e Gestão de Registros (`TabelaAnalitica`, `ReceiptDetailModal`, `EditReceiptModal`, `DeleteConfirmModal`)**
   - Tabela virtualizada (`react-window`) com ordenação por coluna, espelho completo do registro, visualização em tela cheia de fotos/PDFs (`PhotoModal`), edição com recálculo automático e exclusão com confirmação.
5. **Relatórios e Exportações (`exportExcel`, `exportPdf`, `exportIndividualPdf`)**
   - Planilha `.xlsx` formatada com aba de lançamentos + aba de catálogo e regras; relatório executivo PDF em paisagem; ficha individual PDF em retrato com unidade convertida e assinaturas.

### 4.2. Lacunas conhecidas e evolução planejada (`[em aberto]`)

| Tema | Situação atual | Necessidade de produto / negócio | Referência |
| :--- | :--- | :--- | :--- |
| Autenticação real e RBAC | Client-side em `masterUsers.ts`; pátio anônimo | SSO/Auth corporativa, autoria real de lançamentos e perfis distintos (pátio, gestor, auditor) | `docs/HANDOFF.md`, `docs/INTEGRATIONS.md` |
| Armazenamento de anexos | Data URL base64 no documento e `localStorage` | Storage corporativo / SharePoint / Firebase Storage sem risco de limite de 1 MiB | `docs/HANDOFF.md`, `docs/DATA_CONTRACT.md` |
| Banco de dados e schema | Firestore + campos duplicados PT/EN | Escolha de banco definitivo e schema canônico único com migração | `docs/adr/0001-banco-de-dados-em-aberto.md` |
| Catálogo dinâmico de gases | Array fixo em `constants.ts` (15 itens) | CRUD administrativo e importação em lote sem novo deploy | `docs/ROADMAP.md` |
| Tratamento de divergências | Apenas marca o registro como `'divergencia'` ou `'pendente'` | Definir se haverá fluxo de aprovação/baixa de pendência, alertas ou justificativa obrigatória | `[validar com a EGSA]` |
| Consistência de unidades totais | Rótulo `'m³'` fixo em cards/totais mistos | Separar ou exibir corretamente unidades convertidas mistas (`m³`, `kg`, `L`, `t`, `un.`) | `docs/BUSINESS_RULES.md` (§8) |
| Integração ERP & SharePoint | Inexistente | Sincronizar catálogo/pedidos/lançamentos e arquivar evidências | `docs/INTEGRATIONS.md` |
| Operação offline resiliente | Salva apenas local se falhar rede, sem retry automático | Fila de sincronização e aviso explícito de pendência de envio | `docs/DATA_CONTRACT.md` |

### 4.3. Não-escopo explícito desta etapa de handoff
- Não alterar regras matemáticas, layout ou fluxos visuais do protótipo validado antes da validação com a EGSA.
- Não publicar o código em repositório público enquanto credenciais/configurações de protótipo existirem no código.

---

## 5. Requisitos não funcionais

1. **Usabilidade de campo (Mobile-First):** botões principais e campos de entrada de pátio com área de toque confortável (ex.: altura `48px` nos inputs principais e `42px+` em ações de foto), sem overflow horizontal em telas estreitas (`#formulario-data-horario`) e feedback imediato de validação.
2. **Desempenho:** carregamento sob demanda das visões pesadas via `React.lazy`, tabela virtualizada com `react-window` para centenas de linhas sem travamento de scroll e memoização de agregações no Dashboard.
3. **Segurança e Privacidade (pré-requisito para Produção):** nenhuma chave secreta no frontend (`GEMINI_API_KEY` apenas no `server.js`), autenticação server-side para rotas de API (`/api/ocr`) e banco de dados, allowlist de MIME/tamanho, e aprovação formal da TI sobre envio de NFs a provedor externo de OCR (LGPD / sigilo fiscal).
4. **Confiabilidade e Auditoria:** registros não podem ser perdidos em falhas momentâneas de rede; alterações e exclusões em ambiente produtivo devem registrar usuário autenticado e timestamp (`[validar com a EGSA]` política de retenção e soft-delete vs exclusão definitiva).
5. **Acessibilidade e Ergonomia:** suporte a `prefers-reduced-motion`, foco visível por teclado (`:focus-visible`) e alto contraste semântico entre estados (`Conforme`, `Pendente`, `Divergência`).

---

## 6. Premissas, riscos de negócio e decisões pendentes

| # | Questão / Risco | Responsável pela decisão | Impacto se não resolvido |
| :--- | :--- | :--- | :--- |
| 1 | Definir banco definitivo e local de guarda de fotos/NFs | TI + Engenharia | Risco de estouro do limite de 1 MiB no Firestore e retrabalho de integração |
| 2 | Definir provedor de login corporativo e se pátio usa login individual | TI + Operação EGSA | Impede rastreabilidade individual (`criadoPorUid`) e mantém regras abertas |
| 3 | Aprovar envio de NFs para Gemini OCR ou substituir por solução interna | TI / Segurança / Compliance | Bloqueio de conformidade no uso do OCR com NFs reais de fornecedores |
| 4 | Validar catálogo atual, fatores de conversão e padrão da tríade `'Conforme'` | Operação + Qualidade EGSA | Divergência entre estoque físico/faturamento e volume calculado pelo app |
| 5 | Definir formato de integração com ERP e SharePoint | TI + Compras/Almoxarifado | Mantém digitação manual duplicada entre o app e o ERP |
| 6 | Definir política para registros divergentes/pendentes (notificação, bloqueio, edição pós-fechamento) | Qualidade + Gestão EGSA | Registros podem permanecer indefinidamente como pendentes ou serem alterados sem alçada |
