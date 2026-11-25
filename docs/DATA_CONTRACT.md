# Contrato de Dados e Persistência

## Nota arquitetural sobre persistência

A aplicação interage com dados persistidos através da interface `ReceiptsRepository` definida em `src/data/receiptsRepository.ts:5-15`. Os arquivos `src/firebase.ts`, `firebase-applet-config.json` e `firestore.rules` representam **uma implementação atual** desse contrato (`firestoreReceiptsRepository`), podendo ser substituídos por outra implementação corporativa sem alterar os componentes React nem o `GasReceiptContext.tsx` (ver `docs/adr/0001-banco-de-dados-em-aberto.md`).

---

## Entidades de domínio (`src/types/index.ts`)

### `GasReceipt` (`src/types/index.ts:31-57`)
| Campo | Tipo | Obrigatório | Observação |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Sim | ID do documento no repositório ou `rec-<timestamp>` temporário |
| `dateTime` | `string` | Sim | Formato `${date}T${time}:00` na criação/edição |
| `date` | `string` | Sim | `YYYY-MM-DD` |
| `time` | `string` | Sim | `HH:mm` |
| `gasCode` | `string` | Sim | Código do item no catálogo (`GAS-...`) |
| `gasName` | `string` | Sim | Nome resumido do gás |
| `gasFullName` | `string` | Sim | `${code} - ${name}` ou descrição manual em edição |
| `supplier` | `'White Martins' \| 'Messer' \| 'Copa Energia'` | Sim | Fornecedor |
| `invoiceNumber` | `string` | Sim | Número da NF ou `'Sem NF'` quando omitido |
| `quantity` | `number` | Sim | Quantidade recebida (> 0 na criação/edição) |
| `unit` | `UnitType` | Sim | `'Cilindros' \| 'Cesta' \| 'm³' \| 'Litros' \| 'Kg' \| 'Unidades' \| 'Tonelada'` |
| `conversionFactor` | `number` | Sim | `1`, `10` ou `120` |
| `convertedQuantity` | `number` | Sim | `quantity * conversionFactor` |
| `sector` | `SectorType` | Sim | Um dos 9 setores definidos em `src/types/index.ts:5-14` |
| `responsiblePerson` | `string` | Sim | Nome informado livremente no formulário |
| `quantityCheck` | `QuantityCheck` | Sim | `'Conforme' \| 'Com divergência' \| 'Pendente'` |
| `packageCondition` | `PackageCondition` | Sim | `'Conforme' \| 'Não conforme'` |
| `docCheck` | `DocCheck` | Sim | `'Conforme' \| 'Com divergência' \| 'Pendente'` |
| `overallStatus` | `OverallStatus` | Sim | `'conforme' \| 'divergencia' \| 'pendente'` |
| `observations` | `string` | Não | Observações operacionais |
| `photoDataUrl` | `string` | Não | Data URL base64 da foto |
| `invoiceAttachmentUrl` | `string` | Não | Data URL base64 da NF (PDF ou imagem) |
| `invoiceAttachmentName` | `string` | Não | Nome original do arquivo anexado |
| `invoiceAttachmentType` | `'pdf' \| 'image'` | Não | Tipo do anexo de NF |
| `createdAt` | `string` | Sim | Timestamp ISO da criação no cliente |

### Outras entidades
- `GasItem` (`src/types/index.ts:22-29`): `id`, `code`, `name`, `fullName`, `supplier`, `defaultUnit`.
- `FilterState` (`src/types/index.ts:59-68`): `search`, `startDate`, `endDate`, `supplier`, `sector`, `gasType`, `quantityCheck`, `overallStatus`.
- `MasterUser` (`src/types/index.ts:70-74`): `username`, `name`, `role: 'master'`.
- `AdminUser` (`firebase-blueprint.json:105-132`): `email`, `role`, `nome?`, `ativo` (entidade prevista nas regras/blueprint para `/admins/{userId}`, sem consumo ativo no frontend atual).

---

## Contrato `ReceiptsRepository` (`src/data/receiptsRepository.ts:5-15`)

| Método | Assinatura | Comportamento esperado |
| :--- | :--- | :--- |
| `subscribe` | `(onData, onError) => () => void` | Assina stream em tempo real e retorna lista ordenada descendentemente por `dateTime \|\| createdAt`; devolve função de cancelamento |
| `create` | `(receipt: Omit<GasReceipt, 'id'>) => Promise<string>` | Persiste novo recebimento e retorna ID gerado |
| `update` | `(id: string, updatedData: Partial<GasReceipt>) => Promise<void>` | Atualiza campos informados do registro `id` |
| `remove` | `(id: string) => Promise<void>` | Exclui o registro `id` |
| `uploadPhoto` | `(dataUrl: string) => Promise<string>` | Recebe Data URL e retorna URL persistível (atualmente retorna a própria string base64) |
| `checkConnection` | `() => Promise<boolean>` | Opcional; verifica conectividade com o backend |

---

## Mapeamento PT/EN na implementação atual (`firestoreReceiptsRepository`)

A coleção Firestore `/recebimentos/{recebimentoId}` armazena **campos duplicados em português e inglês** (`src/data/receiptsRepository.ts:92-232`):

- **Motivo**: `firebase-blueprint.json:12-87` e `firestore.rules:27-41` exigem chaves em português (como `dataRecebimento`, `itemGas`, `fornecedor`, `quantidade`, `unidade`, `fatorConversao`, `quantidadeConvertida`, `setor`, `responsavel`, `numeroNotaFiscal`, `conferenciaQuantidade`, `condicaoEmbalagens`, `documentacaoConferida`), enquanto a aplicação tipada utiliza `GasReceipt` em inglês.
- **Leitura (`normalizeFirestoreReceipt`, linhas 19-61)**: prioriza chave EN e faz fallback para PT (`data.date || data.dataRecebimento`), convertendo também valores legados:
  - `condicaoEmbalagens === 'Com avaria'` → `packageCondition = 'Não conforme'` (`receiptsRepository.ts:39`)
  - `documentacaoConferida === 'Não'` → `docCheck = 'Com divergência'` (`receiptsRepository.ts:43`)
- **Filtro legado**: documentos com ID `'q5vJBQCKC4Tr40xDziCc'` são ignorados em `subscribe` (`receiptsRepository.ts:74`) e no carregamento de `localStorage` junto ao prefixo `'egsa-rec-'` (`GasReceiptContext.tsx:69`).

---

## Cache e fallback offline (`src/context/GasReceiptContext.tsx`)

- **Cache de recebimentos**: `localStorage` sob a chave `egsa_gas_receipts_v3`. Se não houver dados salvos localmente, inicializa com `INITIAL_RECEIPTS_DATA` (`src/data/constants.ts:227-481`).
- **Atualização otimista**: `addReceipt`, `updateReceipt` e `deleteReceipt` atualizam o estado React imediatamente antes de aguardar `repository`. Em caso de erro do repositório, exibem toast informativo e mantêm a alteração apenas no navegador (não há fila de ressincronização automática posterior).
- **Observação de sincronização**: `subscribe` só sobrescreve o estado/cache local se `remoteList.length > 0` (`GasReceiptContext.tsx:217-224`). Se a coleção remota estiver vazia (0 documentos), o estado local mantém `INITIAL_RECEIPTS_DATA` ou cache prévio.

---

## Requisitos não funcionais observados no código

- **Limite de payload**:
  - Anexos no cliente são convertidos em Data URL base64 e enviados dentro do próprio documento Firestore (cujo limite documentado pela plataforma Firebase é 1 MiB — `não verificado` em runtime; risco detalhado em `docs/HANDOFF.md`).
  - Rota `POST /api/ocr` aceita JSON até `15mb` (`server.js:13`).
- **Performance de lista**: `TabelaAnalitica.tsx:436-443` usa virtualização `react-window` com altura fixa de linha (`48px`) e largura fixa (`1560px`).
