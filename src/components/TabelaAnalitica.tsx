import React, { useState, useMemo, useCallback } from 'react';
import { List, RowComponentProps } from 'react-window';
import { useGasReceipts } from '../context/GasReceiptContext';
import { GasReceipt } from '../types';
import { 
  Table2, 
  Search, 
  FileSpreadsheet, 
  FileDown, 
  Camera, 
  Eye, 
  Trash2, 
  ArrowUpDown,
  Paperclip
} from 'lucide-react';
import { exportReceiptsToExcel } from '../utils/exportExcel';
import { exportReceiptsToPdf } from '../utils/exportPdf';
import { exportIndividualReceiptPdf } from '../utils/exportIndividualPdf';

type RowProps = {
  receipts: GasReceipt[];
  setPhotoModalData: (data: any) => void;
  setSelectedReceiptForDetail: (receipt: GasReceipt) => void;
  setSelectedReceiptForEdit: (receipt: GasReceipt) => void;
  setReceiptToDelete: (receipt: GasReceipt) => void;
  showToast: (msg: string, type?: any) => void;
  isMasterAuthenticated: boolean;
};

// Sub-componente VirtualRow para o react-window (60 FPS com centenas de itens)
const VirtualRow = ({
  index,
  style,
  ariaAttributes,
  receipts,
  setPhotoModalData,
  setSelectedReceiptForDetail,
  setSelectedReceiptForEdit,
  setReceiptToDelete,
  showToast,
  isMasterAuthenticated
}: RowComponentProps<RowProps>): React.ReactElement | null => {
  const r = receipts[index];
  if (!r) return null;

  return (
    <div
      {...ariaAttributes}
      style={style}
      className={`flex items-center text-xs font-sans border-b border-slate-100 hover:bg-sky-50/40 transition-colors ${
        index % 2 === 1 ? 'bg-slate-50/40' : 'bg-white'
      }`}
    >
      {/* Data / Hora */}
      <div className="w-[130px] shrink-0 py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
        {r.date.split('-').reverse().join('/')} <span className="text-slate-400 text-[10px]">{r.time}</span>
      </div>

      {/* Nota Fiscal */}
      <div className="w-[125px] shrink-0 py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          {r.invoiceNumber && r.invoiceNumber !== 'Sem NF' ? (
            <span className="truncate max-w-[85px]" title={r.invoiceNumber}>{r.invoiceNumber}</span>
          ) : (
            <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-400 text-[10px] font-normal italic">
              Sem NF
            </span>
          )}
          {r.invoiceAttachmentUrl && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setPhotoModalData({
                  url: r.invoiceAttachmentUrl!,
                  title: `Nota Fiscal: ${r.invoiceNumber}`,
                  subtitle: r.invoiceAttachmentName || 'Documento Fiscal Anexado',
                  isPdf: r.invoiceAttachmentType === 'pdf',
                  fileName: r.invoiceAttachmentName
                });
              }}
              className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                r.invoiceAttachmentType === 'pdf' 
                  ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' 
                  : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
              }`}
              title={`Ver ${r.invoiceAttachmentType === 'pdf' ? 'PDF' : 'foto'} da NF anexada`}
            >
              <Paperclip className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Gás Homologado */}
      <div className="w-[220px] shrink-0 py-2.5 px-3 truncate" title={r.gasFullName}>
        <span className="font-semibold text-slate-800">{r.gasCode}</span>
        <span className="text-slate-500 block text-[11px] truncate">{r.gasName}</span>
      </div>

      {/* Fornecedor */}
      <div className="w-[160px] shrink-0 py-2.5 px-3 whitespace-nowrap truncate" title={r.supplier}>
        <span className="font-bold text-[#17365D]">{r.supplier}</span>
      </div>

      {/* Quantidade Original */}
      <div className="w-[90px] shrink-0 py-2.5 px-3 text-right font-mono font-bold text-slate-800 tabular-nums whitespace-nowrap">
        {r.quantity}
      </div>

      {/* Unidade */}
      <div className="w-[65px] shrink-0 py-2.5 px-2 text-center text-slate-600 whitespace-nowrap">
        {r.unit}
      </div>

      {/* Fator */}
      <div className="w-[65px] shrink-0 py-2.5 px-2 text-center font-mono text-slate-500 font-bold tabular-nums whitespace-nowrap">
        ×{r.conversionFactor}
      </div>

      {/* Quantidade Convertida */}
      <div className="w-[115px] shrink-0 py-2.5 px-3 text-right font-mono font-extrabold text-emerald-700 tabular-nums whitespace-nowrap">
        {r.convertedQuantity}
      </div>

      {/* Setor */}
      <div className="w-[130px] shrink-0 py-2.5 px-3 text-slate-700 whitespace-nowrap truncate" title={r.sector}>
        {r.sector}
      </div>

      {/* Responsável */}
      <div className="w-[140px] shrink-0 py-2.5 px-3 text-slate-600 whitespace-nowrap truncate" title={r.responsiblePerson}>
        {r.responsiblePerson}
      </div>

      {/* Mini Indicadores de Conferência */}
      <div className="w-[50px] shrink-0 py-2.5 px-2 text-center flex items-center justify-center">
        <span className={`inline-block w-2.5 h-2.5 rounded-full ${
          r.quantityCheck === 'Conforme' ? 'bg-emerald-500' : r.quantityCheck === 'Com divergência' ? 'bg-rose-500' : 'bg-amber-400'
        }`} title={`Qtd: ${r.quantityCheck}`} />
      </div>

      <div className="w-[50px] shrink-0 py-2.5 px-2 text-center flex items-center justify-center">
        <span className={`inline-block w-2.5 h-2.5 rounded-full ${
          r.packageCondition === 'Conforme' ? 'bg-emerald-500' : 'bg-rose-500'
        }`} title={`Embalagens: ${r.packageCondition}`} />
      </div>

      <div className="w-[50px] shrink-0 py-2.5 px-2 text-center flex items-center justify-center">
        <span className={`inline-block w-2.5 h-2.5 rounded-full ${
          r.docCheck === 'Conforme' ? 'bg-emerald-500' : r.docCheck === 'Com divergência' ? 'bg-rose-500' : 'bg-amber-400'
        }`} title={`Doc: ${r.docCheck}`} />
      </div>

      {/* Status Geral */}
      <div className="w-[100px] shrink-0 py-2.5 px-3 text-center whitespace-nowrap flex items-center justify-center">
        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
          r.overallStatus === 'conforme'
            ? 'bg-emerald-100 text-emerald-800'
            : r.overallStatus === 'divergencia'
            ? 'bg-rose-100 text-rose-800'
            : 'bg-amber-100 text-amber-800'
        }`}>
          {r.overallStatus === 'conforme' ? 'Conforme' : r.overallStatus === 'divergencia' ? 'Divergência' : 'Pendente'}
        </span>
      </div>

      {/* Foto */}
      <div className="w-[60px] shrink-0 py-2.5 px-2 text-center whitespace-nowrap flex items-center justify-center">
        {r.photoDataUrl ? (
          <button
            onClick={() => setPhotoModalData({
              url: r.photoDataUrl!,
              title: r.gasName,
              subtitle: `NF: ${r.invoiceNumber} · ${r.date} · ${r.supplier}`
            })}
            className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
            title="Visualizar Foto Ampliada"
          >
            <Camera className="w-4 h-4" />
          </button>
        ) : (
          <span className="text-slate-300">-</span>
        )}
      </div>

      {/* Ações */}
      <div className="w-[110px] shrink-0 py-2.5 px-3 text-center whitespace-nowrap flex items-center justify-center">
        <div className="flex items-center justify-center gap-1">
          <button
            onClick={() => {
              exportIndividualReceiptPdf(r);
              showToast('Ficha individual PDF baixada!', 'success');
            }}
            className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
            title="Baixar Ficha Individual (PDF)"
          >
            <FileDown className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setSelectedReceiptForDetail(r)}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
            title="Espelho Completo"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          {isMasterAuthenticated && (
            <>
              <button
                onClick={() => setSelectedReceiptForEdit(r)}
                className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
                title="Editar Registro"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </button>
              <button
                onClick={() => setReceiptToDelete(r)}
                className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                title="Excluir Registro"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const TabelaAnaliticaComponent: React.FC = () => {
  const { 
    filteredReceipts, 
    filters, 
    setFilters, 
    setSelectedReceiptForDetail, 
    setSelectedReceiptForEdit,
    setReceiptToDelete,
    setPhotoModalData, 
    showToast,
    isMasterAuthenticated
  } = useGasReceipts();

  const [sortField, setSortField] = useState<keyof GasReceipt>('date');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  const handleSort = useCallback((field: keyof GasReceipt) => {
    setSortField(prevField => {
      if (prevField === field) {
        setSortAsc(prevAsc => !prevAsc);
        return field;
      }
      setSortAsc(true);
      return field;
    });
  }, []);

  // Hash único dos recebimentos para memoização estrita das ordenações e renders
  const filteredReceiptsHash = useMemo(() => {
    if (!filteredReceipts || filteredReceipts.length === 0) return 'empty';
    return filteredReceipts
      .map(r => `${r.id}_${r.quantity}_${r.convertedQuantity}_${r.unit}_${r.overallStatus || (r as any).status || ''}_${r.date}`)
      .join('|');
  }, [filteredReceipts]);

  // Ordenação de alta performance memoizada por useMemo
  const sortedReceipts = useMemo(() => {
    return [...filteredReceipts].sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (aVal === undefined || aVal === null) return 1;
      if (bVal === undefined || bVal === null) return -1;

      if (typeof aVal === 'string') {
        return sortAsc 
          ? (aVal as string).localeCompare(bVal as string)
          : (bVal as string).localeCompare(aVal as string);
      }

      if (typeof aVal === 'number') {
        return sortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
      }

      return 0;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredReceiptsHash, sortField, sortAsc]);

  // Objeto de dados repassado para o react-window List
  const rowData = useMemo<RowProps>(() => ({
    receipts: sortedReceipts,
    setPhotoModalData,
    setSelectedReceiptForDetail,
    setSelectedReceiptForEdit,
    setReceiptToDelete,
    showToast,
    isMasterAuthenticated
  }), [
    sortedReceipts,
    setPhotoModalData,
    setSelectedReceiptForDetail,
    setSelectedReceiptForEdit,
    setReceiptToDelete,
    showToast,
    isMasterAuthenticated
  ]);

  // Cálculo de soma total memoizado
  const totalConvertedSum = useMemo(() => {
    return sortedReceipts.reduce((acc, r) => acc + (Number(r.convertedQuantity) || 0), 0);
  }, [sortedReceipts]);

  // Altura dinâmica da lista virtualizada (máximo 520px com scrollbar de 60fps)
  const listHeight = useMemo(() => {
    if (sortedReceipts.length === 0) return 120;
    return Math.min(Math.max(sortedReceipts.length * 48, 160), 520);
  }, [sortedReceipts.length]);

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-4 animate-fade-in">
      
      {/* Barra de Título e Ações Rápidas */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Table2 className="w-4 h-4 text-[#17365D]" />
            <h2 className="text-base sm:text-lg font-bold text-[#17365D]">
              Tabela de Recebimentos de Gases
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            {filteredReceipts.length} registros listados com ordenação e exportação individual.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Campo de Busca na Tabela */}
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar em todas as colunas..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none transition-all"
            />
          </div>

          <button
            onClick={() => {
              try {
                exportReceiptsToExcel(sortedReceipts);
                showToast('Planilha Excel (.xlsx) gerada com sucesso!', 'success');
              } catch {
                showToast('Erro ao exportar planilha Excel.', 'error');
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#107C41] hover:bg-[#0B5A2F] text-white rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Exportar Excel</span>
          </button>

          <button
            onClick={() => {
              try {
                exportReceiptsToPdf(sortedReceipts);
                showToast('Relatório geral em PDF gerado com sucesso!', 'info');
              } catch {
                showToast('Erro ao gerar relatório PDF.', 'error');
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#17365D] hover:bg-[#0D213A] text-white rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Gerar PDF</span>
          </button>
        </div>
      </div>

      {/* Tabela de Dados Virtualizada com react-window */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[1560px]">
            {/* Cabeçalho da Tabela */}
            <div className="flex items-center bg-[#17365D] text-white font-bold uppercase tracking-wider text-[11px] select-none sticky top-0 z-10 shadow-xs">
              <div className="w-[130px] shrink-0 py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors flex items-center gap-1" onClick={() => handleSort('date')}>
                <span>Data / Hora</span>
                <ArrowUpDown className="w-3 h-3 text-sky-300" />
              </div>
              <div className="w-[125px] shrink-0 py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors flex items-center gap-1" onClick={() => handleSort('invoiceNumber')}>
                <span>NF</span>
                <ArrowUpDown className="w-3 h-3 text-sky-300" />
              </div>
              <div className="w-[220px] shrink-0 py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors flex items-center gap-1" onClick={() => handleSort('gasName')}>
                <span>Gás Homologado</span>
                <ArrowUpDown className="w-3 h-3 text-sky-300" />
              </div>
              <div className="w-[160px] shrink-0 py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors flex items-center gap-1" onClick={() => handleSort('supplier')}>
                <span>Fornecedor</span>
                <ArrowUpDown className="w-3 h-3 text-sky-300" />
              </div>
              <div className="w-[90px] shrink-0 py-3 px-3 text-right cursor-pointer hover:bg-[#0D213A] transition-colors flex items-center justify-end gap-1" onClick={() => handleSort('quantity')}>
                <span>Qtd</span>
                <ArrowUpDown className="w-3 h-3 text-sky-300" />
              </div>
              <div className="w-[65px] shrink-0 py-3 px-2 text-center">Unid.</div>
              <div className="w-[65px] shrink-0 py-3 px-2 text-center">Fator</div>
              <div className="w-[115px] shrink-0 py-3 px-3 text-right cursor-pointer hover:bg-[#0D213A] transition-colors flex items-center justify-end gap-1" onClick={() => handleSort('convertedQuantity')}>
                <span>Qtd Conv.</span>
                <ArrowUpDown className="w-3 h-3 text-sky-300" />
              </div>
              <div className="w-[130px] shrink-0 py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors flex items-center gap-1" onClick={() => handleSort('sector')}>
                <span>Setor</span>
                <ArrowUpDown className="w-3 h-3 text-sky-300" />
              </div>
              <div className="w-[140px] shrink-0 py-3 px-3">Responsável</div>
              <div className="w-[50px] shrink-0 py-3 px-2 text-center">Qtd</div>
              <div className="w-[50px] shrink-0 py-3 px-2 text-center">Emb.</div>
              <div className="w-[50px] shrink-0 py-3 px-2 text-center">Doc.</div>
              <div className="w-[100px] shrink-0 py-3 px-3 text-center">Status</div>
              <div className="w-[60px] shrink-0 py-3 px-2 text-center">Foto</div>
              <div className="w-[110px] shrink-0 py-3 px-3 text-center">Ações</div>
            </div>

            {/* Linhas Virtualizadas com react-window */}
            {sortedReceipts.length === 0 ? (
              <div className="py-14 text-center text-slate-400 text-xs">
                Nenhum registro encontrado.
              </div>
            ) : (
              <List
                style={{ height: listHeight, width: 1560 }}
                rowCount={sortedReceipts.length}
                rowHeight={48}
                rowComponent={VirtualRow}
                rowProps={rowData}
                overscanCount={4}
              />
            )}
          </div>
        </div>

        {/* Rodapé Resumo */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span>Legenda:</span>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-[11px]">Conforme</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="text-[11px]">Divergência</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="text-[11px]">Pendente</span>
            </div>
          </div>

          <div className="font-mono text-slate-700 font-bold tabular-nums">
            Total Convertido Listado: {totalConvertedSum.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m³
          </div>
        </div>
      </div>

    </div>
  );
};

export const TabelaAnalitica = React.memo(TabelaAnaliticaComponent);
export default TabelaAnalitica;
