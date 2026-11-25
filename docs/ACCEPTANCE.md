# Checklist de Aceite

> **Estado:** Checklist derivado do código, a confirmar contra o protótipo em execução.

---

## 1. Tela inicial e controle de acesso

- [ ] Ao abrir sem sessão salva, exibe `WelcomeLanding` com opções `"Formulário de Recebimento"` e `"Login"`.
- [ ] Ao escolher modo pátio (`selectPatioMode`), exibe apenas o `FormularioRecebimento` com banner superior contendo `"Início"` e `"Login"`.
- [ ] Clicar em `"Dashboard"` ou `"Tabela"` no `Header` sem estar autenticado abre o `MasterLoginModal` e redireciona para a aba solicitada após autenticação válida (`pendingTabAfterLogin`).
- [ ] Login com usuário ou senha inválidos exibe `"Credenciais inválidas."` sem fechar o modal; campos vazios exibem `"Informe o usuário e a senha."`.
- [ ] Checkbox `"Lembrar neste dispositivo"` persiste sessão em `localStorage` quando marcado e `sessionStorage` quando desmarcado (`GasReceiptContext.tsx:174-178`).
- [ ] Botão `"Sair"` encerra a sessão, limpa `localStorage`/`sessionStorage`, retorna à tela inicial e volta a aba para `'formulario'`.

## 2. Formulário de Recebimento (Pátio)

- [ ] Campos Data (`#input-data-recebimento`), Horário (`#input-horario-entrega`) e NF (`#input-numero-nf`) permanecem contidos e alinhados com largura equivalente em desktop e mobile (sem overflow horizontal no `#formulario-data-horario`).
- [ ] Botões `"Hoje"` e `"Agora"` preenchem respectivamente data (`YYYY-MM-DD`) e horário (`HH:mm`) atuais.
- [ ] Selecionar um gás em `GAS_CATALOG` preenche automaticamente `Unidade de Medida` com `defaultUnit` e exibe o `Fornecedor Homologado` correspondente em modo somente leitura.
- [ ] Regra de conversão:
  - `Cilindros` aplica fator `× 10` (`convertedQuantity = quantity * 10`).
  - `Cesta` aplica fator `× 120` (`convertedQuantity = quantity * 120`).
  - `m³`, `Litros`, `Kg`, `Unidades`, `Tonelada` aplicam fator `× 1`.
  - Item contendo `GAS EMPILHADEIRA` mantém fator `× 1` mesmo quando `Cilindros` está selecionado.
- [ ] Tríade de conformidade atualiza o badge no topo do card em tempo real (`divergencia` > `pendente` > `conforme`).
- [ ] Envio bloqueia quando nenhum gás foi selecionado, quando `quantity <= 0` ou quando `responsiblePerson` está em branco.
- [ ] NF em branco é gravada como `'Sem NF'`.
- [ ] Rascunho é restaurado ao recarregar a página antes do envio e é apagado após envio bem-sucedido.

## 3. Anexos, OCR e Evidência Fotográfica

- [ ] Anexar arquivo de NF acima de `5MB` exibe alerta e ignora o arquivo (`FormularioRecebimento.tsx:248`).
- [ ] Anexar PDF ou imagem válida envia `POST /api/ocr` (quando servidor `server.js` estiver ativo com `GEMINI_API_KEY`); se `invoiceNumber` estiver vazio, preenche com o valor extraído ou fallback numérico do nome do arquivo.
- [ ] Clicar em `"Ver"` no anexo de NF abre o `PhotoModal` renderizando `iframe` para PDF ou `<img>` para imagem com botão de download.
- [ ] Captura via `CameraCaptureModal` ou seleção via galeria (máx. `8MB`) aplica carimbo institucional via `applyWatermark` antes de exibir prévia no formulário.

## 4. Modal animado de confirmação de salvamento

- [ ] Ao clicar em `"Salvar Recebimento"`, abre o `SaveSuccessAnimationModal`, executa a animação sequencial até `2.6s` (anel violeta→ciano, preenchimento com glow, check branco e pop) e permanece parado ao concluir.
- [ ] Botões `"Novo Recebimento"` e `"Ver no Dashboard"` aparecem somente após `saveState === 'success'` e término da animação.
- [ ] Após salvar, o formulário reseta gás, NF, anexos, quantidade (`1`), observações, foto e tríade (`'Conforme'`), mantendo data, hora, setor e responsável.

## 5. Dashboard Gerencial

- [ ] Exibe saudação contextual por horário, nome do usuário autenticado, relógio atualizado a cada segundo e widget climático (`weather.ts` com fallback `Paulínia, SP`).
- [ ] Alternância entre `"Modo Grade"` e `"Modo 3D"` funciona sem erro; clicar no centro de um card no Modo 3D ou nos cards no Modo Grade abre o modal analítico detalhado (`selectedMetricModal`).
- [ ] Filtros de busca textual, fornecedor, setor, status geral e data inicial (`startDate`) atualizam em tempo real KPIs, gráfico `LineChart`, distribuição por fornecedor e lista de lançamentos recentes; botão `"Limpar Filtros"` restaura tudo.
- [ ] Seletor do gráfico alterna entre `Volume (m³)`, `Entradas (NFs)` e `Comparativo`.

## 6. Tabela Analítica, Espelho, Edição e Exclusão

- [ ] Tabela virtualizada (`react-window`) renderiza registros filtrados e permite ordenar por Data/Hora, NF, Gás Homologado, Fornecedor, Qtd, Qtd Conv. e Setor.
- [ ] Clicar em `"Espelho Completo"` abre `ReceiptDetailModal` com todas as informações, anexos e botões de ficha PDF, editar e excluir.
- [ ] `EditReceiptModal` recalcula fator/quantidade convertida e status geral em tempo real ao alterar gás, unidade, quantidade ou tríade, e salva alterações via repositório.
- [ ] `DeleteConfirmModal` exige confirmação explícita antes de chamar `deleteReceipt`.

## 7. Exportações e modo offline

- [ ] Exportar Excel gera arquivo `.xlsx` com 2 abas (`Recebimentos de Gases` e `Catálogo Mestre & Regras`).
- [ ] Exportar PDF geral gera A4 paisagem com 5 KPIs e tabela; Ficha Individual PDF gera A4 retrato com assinatura e unidade convertida correta (`getConvertedUnitLabel`).
- [ ] Exportar com lista vazia exibe alerta e não gera arquivo corrompido.
- [ ] Em falha de rede/Firestore, operações preservam dados no estado local e `localStorage` (`egsa_gas_receipts_v3`), atualizando o indicador do `Header` para `'Local'`.
