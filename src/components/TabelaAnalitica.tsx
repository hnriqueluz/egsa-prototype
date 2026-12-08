import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { getReceiptItems } from '../data/companies';
import { GasReceipt, PeriodFilter } from '../types';
import { CompanyMultiSelect } from './ui/CompanyMultiSelect';
import { PERIOD_OPTIONS, buildFilterOptions, resolveCompanyScopeProfile } from '../utils/filterReceipts';
import {
  Table2,
  Search,
  FileSpreadsheet,
  FileDown,
  Camera,
  Eye,
  Trash2,
  ArrowUpDown,
  Paperclip,
  ArrowLeft,
  X,
  BarChart3,
  Sliders,
  ClipboardList,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Edit3,
  ChevronsUpDown
} from 'lucide-react';
import { exportReceiptsToExcel } from '../utils/exportExcel';
import { exportReceiptsToPdf } from '../utils/exportPdf';
import { exportIndividualReceiptPdf } from '../utils/exportIndividualPdf';

const INITIAL_VISIBLE_ROWS = 100;

const TabelaAnaliticaComponent: React.FC = () => {
  const {
    receipts,
    filteredReceipts,
    filters,
    setFilters,
    resetFilters,
    selectedReceiptForDetail,
    setSelectedReceiptForDetail,
    selectedReceiptForEdit,
    setSelectedReceiptForEdit,
    receiptToDelete,
    setReceiptToDelete,
    photoModalData,
    setPhotoModalData,
    showToast,
    isMasterAuthenticated,
    companies,
    selectedCompany,
    setAdminSection,
    setActiveTab
  } = useGasReceipts();

  const [sortField, setSortField] = useState<keyof GasReceipt>('date');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [expandedRowIds, setExpandedRowIds] = useState<Set<string>>(() => new Set());
  const [visibleLimit, setVisibleLimit] = useState<number>(INITIAL_VISIBLE_ROWS);

  // Trava o scroll da página principal enquanto a tabela está em tela cheia
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const hasOpenModal = Boolean(
    selectedReceiptForDetail ||
    selectedReceiptForEdit ||
    receiptToDelete ||
    photoModalData
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !hasOpenModal) {
        setAdminSection('dashboard');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasOpenModal, setAdminSection]);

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

  const companyShortNames = useMemo(() => {
    const map: Record<string, string> = {};
    companies.forEach(c => {
      map[c.id] = c.shortName;
    });
    return map;
  }, [companies]);

  const baseCompanyReceipts = receipts;

  // Opções dinâmicas de filtro (Gás, Fornecedor, Setor) para as empresas selecionadas
  const filterOptions = useMemo(
    () => buildFilterOptions(companies, filters.companyIds, baseCompanyReceipts),
    [companies, filters.companyIds, baseCompanyReceipts]
  );

  const tableFilteredReceipts = filteredReceipts;

  const isDefaultSingleCompany =
    filters.companyIds.length === 1 && filters.companyIds[0] === selectedCompany.id;

  const hasActiveFilters = Boolean(
    filters.search ||
    filters.period ||
    !isDefaultSingleCompany ||
    filters.supplier ||
    filters.sector ||
    filters.gasType ||
    filters.quantityCheck ||
    filters.overallStatus
  );

  const handleClearAllFilters = () => {
    resetFilters();
    setVisibleLimit(INITIAL_VISIBLE_ROWS);
  };

  const filteredReceiptsHash = useMemo(() => {
    if (!tableFilteredReceipts || tableFilteredReceipts.length === 0) return 'empty';
    return tableFilteredReceipts
      .map(r => `${r.id}_${r.companyId || ''}_${r.items?.length || 1}_${r.quantity}_${r.convertedQuantity}_${r.overallStatus || ''}_${r.date}`)
      .join('|');
  }, [tableFilteredReceipts]);

  const sortedReceipts = useMemo(() => {
    return [...tableFilteredReceipts].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];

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

  const visibleReceipts = useMemo(() => {
    return sortedReceipts.slice(0, visibleLimit);
  }, [sortedReceipts, visibleLimit]);

  const showCompanyColumn = filters.companyIds.length !== 1;
  const totalColumnCount = showCompanyColumn ? 11 : 10;

  const toggleRowExpand = useCallback((id: string) => {
    setExpandedRowIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const areAllVisibleExpanded = useMemo(() => {
    if (visibleReceipts.length === 0) return false;
    return visibleReceipts.every(r => expandedRowIds.has(r.id));
  }, [visibleReceipts, expandedRowIds]);

  const toggleExpandAll = useCallback(() => {
    if (areAllVisibleExpanded) {
      setExpandedRowIds(new Set());
    } else {
      setExpandedRowIds(new Set(visibleReceipts.map(r => r.id)));
    }
  }, [areAllVisibleExpanded, visibleReceipts]);

  const totalConvertedSum = useMemo(() => {
    return sortedReceipts.reduce((acc, r) => acc + (Number(r.convertedQuantity) || 0), 0);
  }, [sortedReceipts]);

  const exportCompanyProfile = useMemo(
    () => resolveCompanyScopeProfile(companies, filters.companyIds, selectedCompany),
    [companies, filters.companyIds, selectedCompany]
  );

  return (
    <div
      className="fixed inset-0 z-[45] bg-slate-100 flex flex-col overflow-hidden animate-fade-in"
      role="region"
      aria-label="Tabela Analítica"
    >
      {/* Barra Superior */}
      <header className="bg-[#17365D] text-white border-b border-[#0D213A] px-4 sm:px-6 py-2.5 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setAdminSection('dashboard')}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
              title="Voltar ao Dashboard (Esc)"
              aria-label="Voltar ao Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <Table2 className="w-4 h-4 text-sky-300 shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Tabela Analítica
              </h2>
              <span className="text-xs font-mono text-sky-200 tabular-nums shrink-0">
                · {sortedReceipts.length}/{baseCompanyReceipts.length}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="hidden md:flex items-center gap-1 bg-[#0D213A]/60 p-1 rounded-xl border border-white/10 mr-1">
              <button
                type="button"
                onClick={() => setAdminSection('dashboard')}
                title="Dashboard"
                aria-label="Dashboard"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <BarChart3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setAdminSection('controle')}
                title="Central de Controle"
                aria-label="Central de Controle"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Sliders className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('formulario')}
                title="Formulário"
                aria-label="Formulário"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <ClipboardList className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (sortedReceipts.length === 0) {
                  showToast('Não há registros para exportar com os filtros atuais.', 'info');
                  return;
                }
                try {
                  exportReceiptsToExcel(sortedReceipts, exportCompanyProfile);
                  showToast('Planilha Excel gerada!', 'success');
                } catch {
                  showToast('Erro ao exportar Excel.', 'error');
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#107C41] hover:bg-[#0B5A2F] text-white rounded-xl transition-colors cursor-pointer"
              title="Exportar Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Excel</span>
            </button>

            <button
              type="button"
              onClick={() => {
                try {
                  exportReceiptsToPdf(sortedReceipts, exportCompanyProfile);
                  showToast('PDF gerado!', 'info');
                } catch {
                  showToast('Erro ao gerar PDF.', 'error');
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl transition-colors cursor-pointer"
              title="Gerar PDF"
            >
              <FileDown className="w-3.5 h-3.5 text-rose-300" />
              <span className="hidden sm:inline">PDF</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('dashboard')}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-500/80 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer"
              title="Fechar (Esc)"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Barra de Filtros em Grade Fixa (Sem Sobreposição) */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 shrink-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-center">
          <div className="relative w-full min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar NF, gás, responsável..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="w-full min-w-0 h-9 pl-8 pr-3 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none transition-all box-border"
            />
          </div>

          <CompanyMultiSelect
            companies={companies}
            selectedIds={filters.companyIds}
            activeCompanyId={selectedCompany.id}
            onChange={(nextIds) => setFilters(prev => ({ ...prev, companyIds: nextIds }))}
          />

          <select
            aria-label="Tipo de Gás"
            value={filters.gasType}
            onChange={(e) => setFilters(prev => ({ ...prev, gasType: e.target.value }))}
            className="w-full min-w-0 h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800 box-border"
          >
            <option value="">Gás: Todos</option>
            {filterOptions.gases.map(g => (
              <option key={g.code} value={g.code}>
                {g.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Fornecedor"
            value={filters.supplier}
            onChange={(e) => setFilters(prev => ({ ...prev, supplier: e.target.value }))}
            className="w-full min-w-0 h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800 box-border"
          >
            <option value="">Fornecedor: Todos</option>
            {filterOptions.suppliers.map(supp => (
              <option key={supp} value={supp}>{supp}</option>
            ))}
          </select>

          <select
            aria-label="Setor"
            value={filters.sector}
            onChange={(e) => setFilters(prev => ({ ...prev, sector: e.target.value }))}
            className="w-full min-w-0 h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800 box-border"
          >
            <option value="">Setor: Todos</option>
            {filterOptions.sectors.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            aria-label="Status"
            value={filters.overallStatus}
            onChange={(e) => setFilters(prev => ({ ...prev, overallStatus: e.target.value }))}
            className="w-full min-w-0 h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800 box-border"
          >
            <option value="">Status: Todos</option>
            <option value="conforme">Conforme</option>
            <option value="divergencia">Não conforme</option>
          </select>

          <select
            aria-label="Período"
            value={filters.period}
            onChange={(e) => setFilters(prev => ({ ...prev, period: e.target.value as PeriodFilter }))}
            className="w-full min-w-0 h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800 box-border"
          >
            {PERIOD_OPTIONS.map(opt => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 min-w-0">
            <select
              aria-label="Conferência"
              value={filters.quantityCheck}
              onChange={(e) => setFilters(prev => ({ ...prev, quantityCheck: e.target.value }))}
              className="flex-1 min-w-0 h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800 box-border"
            >
              <option value="">Conferência: Todas</option>
              <option value="Conforme">Qtd Conforme</option>
              <option value="Não conforme">Qtd Não conforme</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="h-9 px-2.5 flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Limpar filtros"
              >
                <X className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Área da Tabela com Linhas Expansíveis (estilo Data Table 4) */}
      <div className="flex-1 min-h-0 p-3 sm:p-4 flex flex-col">
        <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-auto">
            {sortedReceipts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-16 text-center text-slate-400 text-xs">
                <p className="font-semibold text-slate-600">
                  Nenhum registro encontrado.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearAllFilters}
                    className="mt-2.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors cursor-pointer"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full min-w-[980px] text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-[#17365D] text-white font-semibold uppercase tracking-wider text-[11px] select-none">
                  <tr>
                    <th className="w-10 py-3 px-2 text-center">
                      <button
                        type="button"
                        onClick={toggleExpandAll}
                        title={areAllVisibleExpanded ? 'Recolher tudo' : 'Expandir tudo'}
                        aria-label={areAllVisibleExpanded ? 'Recolher tudo' : 'Expandir tudo'}
                        className="p-1 rounded hover:bg-white/10 text-sky-200 hover:text-white transition-colors cursor-pointer inline-flex items-center justify-center"
                      >
                        <ChevronsUpDown className="w-3.5 h-3.5" />
                      </button>
                    </th>
                    <th
                      className="py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors whitespace-nowrap"
                      onClick={() => handleSort('date')}
                    >
                      <span className="inline-flex items-center gap-1">
                        Data
                        <ArrowUpDown className="w-3 h-3 text-sky-300" />
                      </span>
                    </th>
                    {showCompanyColumn && (
                      <th className="py-3 px-3 whitespace-nowrap">Empresa</th>
                    )}
                    <th
                      className="py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors whitespace-nowrap"
                      onClick={() => handleSort('invoiceNumber')}
                    >
                      <span className="inline-flex items-center gap-1">
                        NF
                        <ArrowUpDown className="w-3 h-3 text-sky-300" />
                      </span>
                    </th>
                    <th
                      className="py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors"
                      onClick={() => handleSort('gasName')}
                    >
                      <span className="inline-flex items-center gap-1">
                        Gás / Itens
                        <ArrowUpDown className="w-3 h-3 text-sky-300" />
                      </span>
                    </th>
                    <th
                      className="py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors whitespace-nowrap"
                      onClick={() => handleSort('supplier')}
                    >
                      <span className="inline-flex items-center gap-1">
                        Fornecedor
                        <ArrowUpDown className="w-3 h-3 text-sky-300" />
                      </span>
                    </th>
                    <th
                      className="py-3 px-3 text-right cursor-pointer hover:bg-[#0D213A] transition-colors whitespace-nowrap"
                      onClick={() => handleSort('quantity')}
                    >
                      <span className="inline-flex items-center justify-end gap-1">
                        Qtd
                        <ArrowUpDown className="w-3 h-3 text-sky-300" />
                      </span>
                    </th>
                    <th
                      className="py-3 px-3 text-right cursor-pointer hover:bg-[#0D213A] transition-colors whitespace-nowrap"
                      onClick={() => handleSort('convertedQuantity')}
                    >
                      <span className="inline-flex items-center justify-end gap-1">
                        Convertida
                        <ArrowUpDown className="w-3 h-3 text-sky-300" />
                      </span>
                    </th>
                    <th
                      className="py-3 px-3 cursor-pointer hover:bg-[#0D213A] transition-colors whitespace-nowrap"
                      onClick={() => handleSort('sector')}
                    >
                      <span className="inline-flex items-center gap-1">
                        Setor
                        <ArrowUpDown className="w-3 h-3 text-sky-300" />
                      </span>
                    </th>
                    <th className="py-3 px-3 text-center whitespace-nowrap">Status</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {visibleReceipts.map((r) => {
                    const lineItems = getReceiptItems(r);
                    const isMulti = lineItems.length > 1;
                    const isExpanded = expandedRowIds.has(r.id);
                    const rowCompanyShort = companyShortNames[r.companyId || 'EGSA'] || r.companyId || 'EGSA';
                    const isConforme = r.overallStatus === 'conforme';

                    return (
                      <React.Fragment key={r.id}>
                        <tr
                          onClick={() => toggleRowExpand(r.id)}
                          aria-expanded={isExpanded}
                          className={`cursor-pointer transition-colors ${
                            isExpanded
                              ? 'bg-sky-50/70'
                              : 'bg-white hover:bg-slate-50/90'
                          }`}
                        >
                          {/* Expandir */}
                          <td className="w-10 py-3 px-2 text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleRowExpand(r.id);
                              }}
                              aria-label={isExpanded ? 'Recolher detalhes' : 'Expandir detalhes'}
                              className="p-1 rounded-md text-slate-400 hover:text-[#17365D] hover:bg-slate-100 transition-colors inline-flex items-center justify-center cursor-pointer"
                            >
                              <ChevronRight
                                className={`w-4 h-4 transition-transform duration-150 ${
                                  isExpanded ? 'rotate-90 text-[#17365D]' : ''
                                }`}
                              />
                            </button>
                          </td>

                          {/* Data / Hora */}
                          <td className="py-3 px-3 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                            {r.date.split('-').reverse().join('/')}{' '}
                            <span className="text-slate-400 text-[11px]">{r.time}</span>
                          </td>

                          {/* Empresa */}
                          {showCompanyColumn && (
                            <td className="py-3 px-3 whitespace-nowrap font-semibold text-[#17365D]">
                              {rowCompanyShort}
                            </td>
                          )}

                          {/* NF */}
                          <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {r.invoiceNumber && r.invoiceNumber !== 'Sem NF' ? (
                                <span className="font-mono tabular-nums">{r.invoiceNumber}</span>
                              ) : (
                                <span className="text-slate-400 text-[11px] font-normal italic">
                                  Sem NF
                                </span>
                              )}
                              {r.invoiceAttachmentUrl && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPhotoModalData({
                                      url: r.invoiceAttachmentUrl!,
                                      title: `NF ${r.invoiceNumber}`,
                                      subtitle: r.invoiceAttachmentName || 'Documento Fiscal',
                                      isPdf: r.invoiceAttachmentType === 'pdf',
                                      fileName: r.invoiceAttachmentName,
                                      companyName: rowCompanyShort || selectedCompany.displayName
                                    });
                                  }}
                                  className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                                    r.invoiceAttachmentType === 'pdf'
                                      ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                                      : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
                                  }`}
                                  title="Ver anexo da NF"
                                >
                                  <Paperclip className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Gás / Itens */}
                          <td
                            className="py-3 px-3 max-w-[260px]"
                            title={
                              isMulti
                                ? lineItems.map(it => `${it.gasCode} - ${it.gasName}`).join(' · ')
                                : r.gasFullName
                            }
                          >
                            <div className="font-semibold text-slate-800 truncate">
                              {isMulti ? `${lineItems.length} gases · ${r.gasCode}` : `${r.gasCode} · ${r.gasName}`}
                            </div>
                            {isMulti && (
                              <div className="text-[11px] text-slate-500 truncate">
                                {lineItems.map(it => it.gasCode).join(' · ')}
                              </div>
                            )}
                          </td>

                          {/* Fornecedor */}
                          <td className="py-3 px-3 font-semibold text-[#17365D] whitespace-nowrap">
                            {r.supplier}
                          </td>

                          {/* Qtd Original */}
                          <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                            {r.quantity}{' '}
                            <span className="text-[11px] font-sans text-slate-400">{r.unit}</span>
                          </td>

                          {/* Qtd Convertida */}
                          <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                            {r.convertedQuantity} <span className="text-[11px] font-normal text-slate-400">m³</span>
                          </td>

                          {/* Setor */}
                          <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                            {r.sector}
                          </td>

                          {/* Status */}
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                                isConforme ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  isConforme ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {isConforme ? 'Conforme' : 'Não conforme'}
                            </span>
                          </td>

                          {/* Ações */}
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-0.5">
                              {r.photoDataUrl && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPhotoModalData({
                                      url: r.photoDataUrl!,
                                      title: r.gasName,
                                      subtitle: `NF: ${r.invoiceNumber} · ${r.date} · ${r.supplier}`,
                                      companyName: rowCompanyShort || selectedCompany.displayName
                                    });
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
                                  title="Ver foto"
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  exportIndividualReceiptPdf(r);
                                  showToast('PDF individual baixado!', 'success');
                                }}
                                className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
                                title="Baixar PDF"
                              >
                                <FileDown className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedReceiptForDetail(r);
                                }}
                                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                                title="Detalhes"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {isMasterAuthenticated && (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedReceiptForEdit(r);
                                    }}
                                    className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
                                    title="Editar"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setReceiptToDelete(r);
                                    }}
                                    className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                                    title="Excluir"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Painel Expansível da Linha (Data Table 4) */}
                        {isExpanded && (
                          <tr className="bg-slate-50/85">
                            <td colSpan={totalColumnCount} className="p-0 border-t border-slate-200/80">
                              <div className="px-6 py-4 space-y-4">
                                {/* Grid de Itens do Recebimento */}
                                <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
                                  <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                        <th className="py-2 px-3">Código · Gás</th>
                                        <th className="py-2 px-3">Fornecedor</th>
                                        <th className="py-2 px-3 text-right">Qtd Original</th>
                                        <th className="py-2 px-3 text-center">Unidade</th>
                                        <th className="py-2 px-3 text-center">Fator</th>
                                        <th className="py-2 px-3 text-right">Convertido</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {lineItems.map((item, itemIdx) => (
                                        <tr key={`${r.id}-item-${itemIdx}`} className="text-slate-700">
                                          <td className="py-2 px-3 font-medium text-slate-800">
                                            <span className="font-mono text-[#17365D] font-bold mr-1.5">{item.gasCode}</span>
                                            {item.gasName}
                                          </td>
                                          <td className="py-2 px-3 text-slate-600">{item.supplier}</td>
                                          <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums">{item.quantity}</td>
                                          <td className="py-2 px-3 text-center text-slate-500">{item.unit}</td>
                                          <td className="py-2 px-3 text-center font-mono text-slate-500 tabular-nums">×{item.conversionFactor}</td>
                                          <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                                            {item.convertedQuantity} m³
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>

                                {/* Linha Inferior: Conferência, Responsável e Observações */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs items-start">
                                  <div className="space-y-1">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                      Conferência
                                    </span>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700">
                                      <span className="inline-flex items-center gap-1">
                                        {r.quantityCheck === 'Conforme' ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        ) : (
                                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                                        )}
                                        Qtd: <strong className="font-semibold">{r.quantityCheck}</strong>
                                      </span>
                                      <span className="inline-flex items-center gap-1">
                                        {r.packageCondition === 'Conforme' ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        ) : (
                                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                                        )}
                                        Embalagens: <strong className="font-semibold">{r.packageCondition}</strong>
                                      </span>
                                      <span className="inline-flex items-center gap-1">
                                        {r.docCheck === 'Conforme' ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        ) : (
                                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                                        )}
                                        Documentação: <strong className="font-semibold">{r.docCheck}</strong>
                                      </span>
                                    </div>
                                  </div>

                                  <div className="space-y-1">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                      Responsável & Unidade
                                    </span>
                                    <p className="text-slate-700 font-medium">
                                      {r.responsiblePerson} · <span className="text-slate-500">{rowCompanyShort} · {r.sector}</span>
                                    </p>
                                  </div>

                                  <div className="space-y-1">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                      Observações
                                    </span>
                                    <p className="text-slate-600">
                                      {r.observations ? r.observations : <span className="text-slate-400 italic">Sem observações</span>}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Carregar mais linhas caso haja mais de 100 */}
          {sortedReceipts.length > visibleLimit && (
            <div className="px-4 py-2 bg-white border-t border-slate-200 flex items-center justify-center shrink-0">
              <button
                type="button"
                onClick={() => setVisibleLimit(prev => prev + INITIAL_VISIBLE_ROWS)}
                className="px-4 py-1.5 text-xs font-semibold text-[#17365D] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Carregar mais ({sortedReceipts.length - visibleLimit} restantes)
              </button>
            </div>
          )}

          {/* Rodapé Resumo */}
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[11px]">Conforme</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span className="text-[11px]">Não conforme</span>
              </div>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                · Clique na linha para expandir itens
              </span>
            </div>

            <div className="font-mono text-slate-700 font-bold tabular-nums">
              Total: {totalConvertedSum.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m³
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TabelaAnalitica = React.memo(TabelaAnaliticaComponent);
export default TabelaAnalitica;
