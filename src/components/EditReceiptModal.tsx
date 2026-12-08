import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import {
  calculateCompanyConversion,
  calculateOverallStatus,
  getConvertedUnitLabel,
  getReceiptItems,
  summarizeReceiptItems
} from '../data/companies';
import {
  SupplierName,
  SectorType,
  UnitType,
  QuantityCheck,
  PackageCondition,
  DocCheck,
  OverallStatus,
  GasReceiptItem
} from '../types';
import {
  X,
  Save,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Receipt,
  User,
  Calculator,
  Camera,
  Upload,
  Paperclip,
  FileText,
  Trash2,
  Eye,
  Image as ImageIcon,
  Plus
} from 'lucide-react';

interface EditGasLine {
  uid: string;
  selectedGasId: string;
  gasCode: string;
  gasName: string;
  customGasFullName: string;
  supplier: SupplierName;
  quantity: number | string;
  unit: UnitType;
}

export const EditReceiptModal: React.FC = () => {
  const {
    selectedReceiptForEdit,
    setSelectedReceiptForEdit,
    updateReceipt,
    isSyncing,
    setPhotoModalData,
    selectedCompany,
    getDynamicCompanyProfile
  } = useGasReceipts();

  const companyProfile = useMemo(
    () => getDynamicCompanyProfile(selectedReceiptForEdit?.companyId || selectedCompany?.id),
    [getDynamicCompanyProfile, selectedReceiptForEdit?.companyId, selectedCompany?.id]
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const invoiceFileInputRef = useRef<HTMLInputElement>(null);

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');

  const [invoiceAttachmentUrl, setInvoiceAttachmentUrl] = useState('');
  const [invoiceAttachmentName, setInvoiceAttachmentName] = useState('');
  const [invoiceAttachmentType, setInvoiceAttachmentType] = useState<'pdf' | 'image'>('pdf');

  const [editItems, setEditItems] = useState<EditGasLine[]>([]);
  const [sector, setSector] = useState<SectorType>(companyProfile.defaultSector);
  const [responsiblePerson, setResponsiblePerson] = useState('');
  const [quantityCheck, setQuantityCheck] = useState<QuantityCheck>('Conforme');
  const [packageCondition, setPackageCondition] = useState<PackageCondition>('Conforme');
  const [docCheck, setDocCheck] = useState<DocCheck>('Conforme');
  const [overallStatus, setOverallStatus] = useState<OverallStatus>('conforme');
  const [observations, setObservations] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Sincronizar dados quando o modal abre
  useEffect(() => {
    if (selectedReceiptForEdit) {
      const r = selectedReceiptForEdit;
      setDate(r.date || '');
      setTime(r.time || '');
      setInvoiceNumber(r.invoiceNumber === 'Sem NF' ? '' : r.invoiceNumber);
      setInvoiceAttachmentUrl(r.invoiceAttachmentUrl || '');
      setInvoiceAttachmentName(r.invoiceAttachmentName || '');
      setInvoiceAttachmentType(r.invoiceAttachmentType || 'pdf');

      const sourceItems = getReceiptItems(r);
      const mappedLines: EditGasLine[] = sourceItems.map((it, idx) => {
        const matchedGas =
          companyProfile.gasCatalog.find(g => g.fullName === it.gasFullName) ||
          companyProfile.gasCatalog.find(g => g.code === it.gasCode && g.name === it.gasName) ||
          companyProfile.gasCatalog.find(g => g.code === it.gasCode);

        return {
          uid: it.id || `line-${idx}-${Date.now()}`,
          selectedGasId: matchedGas ? matchedGas.id : 'custom',
          gasCode: matchedGas ? matchedGas.code : it.gasCode || 'GAS',
          gasName: matchedGas ? matchedGas.name : it.gasName || it.gasFullName,
          customGasFullName: matchedGas ? matchedGas.fullName : it.gasFullName,
          supplier: it.supplier || companyProfile.suppliers[0] || '',
          quantity: it.quantity,
          unit: it.unit || companyProfile.defaultUnit
        };
      });

      setEditItems(mappedLines);
      setSector(r.sector);
      setResponsiblePerson(r.responsiblePerson);
      setQuantityCheck(r.quantityCheck === 'Não conforme' ? 'Não conforme' : 'Conforme');
      setPackageCondition(r.packageCondition === 'Não conforme' ? 'Não conforme' : 'Conforme');
      setDocCheck(r.docCheck === 'Não conforme' ? 'Não conforme' : 'Conforme');
      setOverallStatus(r.overallStatus);
      setObservations(r.observations || '');
      setPhotoDataUrl(r.photoDataUrl || '');
      setErrorMessage('');
    }
  }, [selectedReceiptForEdit, companyProfile]);

  useEffect(() => {
    const calculated = calculateOverallStatus(quantityCheck, packageCondition, docCheck);
    setOverallStatus(calculated);
  }, [quantityCheck, packageCondition, docCheck]);

  const computedItems = useMemo(() => {
    return editItems.map(line => {
      const qtyNum = Number(line.quantity) || 0;
      const conv = calculateCompanyConversion(
        line.customGasFullName,
        line.unit,
        qtyNum,
        companyProfile
      );
      return {
        ...line,
        qtyNum,
        factor: conv.factor,
        convertedQuantity: conv.convertedQuantity
      };
    });
  }, [editItems, companyProfile]);

  const totalConvertedSum = useMemo(
    () =>
      Math.round(
        computedItems.reduce((acc, it) => acc + it.convertedQuantity, 0) * 100
      ) / 100,
    [computedItems]
  );

  if (!selectedReceiptForEdit) return null;

  const handleLineGasChange = (uid: string, gasId: string) => {
    const gas = companyProfile.gasCatalog.find(g => g.id === gasId);
    setEditItems(prev =>
      prev.map(line => {
        if (line.uid !== uid) return line;
        if (gas) {
          return {
            ...line,
            selectedGasId: gasId,
            gasCode: gas.code,
            gasName: gas.name,
            customGasFullName: gas.fullName,
            supplier: gas.supplier,
            unit: gas.defaultUnit
          };
        }
        return {
          ...line,
          selectedGasId: 'custom'
        };
      })
    );
  };

  const handleUpdateLine = (uid: string, patch: Partial<EditGasLine>) => {
    setEditItems(prev => prev.map(line => (line.uid === uid ? { ...line, ...patch } : line)));
  };

  const handleAddLine = () => {
    const defaultGas = companyProfile.gasCatalog.find(g => g.active !== false) || companyProfile.gasCatalog[0];
    setEditItems(prev => [
      ...prev,
      {
        uid: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        selectedGasId: defaultGas ? defaultGas.id : 'custom',
        gasCode: defaultGas ? defaultGas.code : 'GAS',
        gasName: defaultGas ? defaultGas.name : '',
        customGasFullName: defaultGas ? defaultGas.fullName : '',
        supplier: defaultGas ? defaultGas.supplier : companyProfile.suppliers[0] || '',
        quantity: 1,
        unit: defaultGas ? defaultGas.defaultUnit : companyProfile.defaultUnit
      }
    ]);
  };

  const handleRemoveLine = (uid: string) => {
    setEditItems(prev => (prev.length <= 1 ? prev : prev.filter(l => l.uid !== uid)));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMessage('A foto deve ter no máximo 5MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = event => {
        if (event.target?.result) {
          setPhotoDataUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInvoiceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setErrorMessage('O anexo da Nota Fiscal deve ter no máximo 2MB.');
        if (e.target) e.target.value = '';
        return;
      }
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const type: 'pdf' | 'image' = isPdf ? 'pdf' : 'image';
      const reader = new FileReader();
      reader.onload = event => {
        if (event.target?.result) {
          setInvoiceAttachmentUrl(event.target.result as string);
          setInvoiceAttachmentName(file.name);
          setInvoiceAttachmentType(type);
        }
      };
      reader.readAsDataURL(file);
      if (e.target) e.target.value = '';
    }
  };

  const handleRemoveInvoice = () => {
    setInvoiceAttachmentUrl('');
    setInvoiceAttachmentName('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedReceiptForEdit) return;
    if (!date) {
      setErrorMessage('Informe a data do recebimento.');
      return;
    }

    if (computedItems.some(it => !it.customGasFullName.trim())) {
      setErrorMessage('Selecione ou informe o gás em todos os itens.');
      return;
    }

    if (computedItems.some(it => isNaN(it.qtyNum) || it.qtyNum <= 0)) {
      setErrorMessage('Todas as quantidades devem ser maiores que zero.');
      return;
    }

    if (!responsiblePerson.trim()) {
      setErrorMessage('Informe o nome do conferente/responsável.');
      return;
    }

    const isValidDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
    const effectiveTime = time || selectedReceiptForEdit.time || '00:00';
    const isValidTime = /^\d{2}:\d{2}$/.test(effectiveTime);

    if (!isValidDate) {
      setErrorMessage('Informe uma data válida no formato AAAA-MM-DD.');
      return;
    }

    if (!isValidTime) {
      setErrorMessage('Informe um horário válido no formato HH:MM.');
      return;
    }

    const builtItems: GasReceiptItem[] = computedItems.map(it => {
      const matchedGas =
        companyProfile.gasCatalog.find(g => g.id === it.selectedGasId) ||
        companyProfile.gasCatalog.find(g => g.fullName === it.customGasFullName);
      return {
        id: it.uid,
        gasCode: matchedGas ? matchedGas.code : it.gasCode || 'GAS',
        gasName: matchedGas ? matchedGas.name : it.customGasFullName,
        gasFullName: it.customGasFullName,
        supplier: it.supplier,
        quantity: it.qtyNum,
        unit: it.unit,
        conversionFactor: it.factor,
        convertedQuantity: it.convertedQuantity
      };
    });

    const summary = summarizeReceiptItems(builtItems);
    const finalInvoice = invoiceNumber.trim() || 'Sem NF';
    const dateTime = `${date}T${effectiveTime}:00`;

    try {
      await updateReceipt(selectedReceiptForEdit.id, {
        companyId: companyProfile.id,
        date,
        time: effectiveTime,
        dateTime,
        invoiceNumber: finalInvoice,
        gasCode: summary.gasCode,
        gasName: summary.gasName,
        gasFullName: summary.gasFullName,
        supplier: summary.supplier,
        quantity: summary.quantity,
        unit: summary.unit,
        conversionFactor: summary.conversionFactor,
        convertedQuantity: summary.convertedQuantity,
        items: builtItems,
        sector,
        responsiblePerson: responsiblePerson.trim(),
        quantityCheck,
        packageCondition,
        docCheck,
        overallStatus,
        observations: observations.trim() || '',
        photoDataUrl: photoDataUrl || '',
        invoiceAttachmentUrl: invoiceAttachmentUrl || undefined,
        invoiceAttachmentName: invoiceAttachmentName || undefined,
        invoiceAttachmentType: invoiceAttachmentUrl ? invoiceAttachmentType : undefined
      });

      setSelectedReceiptForEdit(null);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar as alterações no banco de dados.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6 flex min-h-full items-center justify-center animate-fade-in"
      onClick={() => !isSyncing && setSelectedReceiptForEdit(null)}
    >
      <div
        className="relative bg-white rounded-2xl border border-[#E2E8F0] max-w-3xl w-full my-auto overflow-hidden animate-scale-up flex flex-col max-h-[92vh]"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white p-4 sm:p-5 border-b border-[#E2E8F0] relative shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-3 pr-8 min-w-0">
            <img
              src="/assets/aistudio/logo_6bc9fbd0.png"
              alt="EGSA Logo"
              className="h-6 w-auto object-contain shrink-0"
            />
            <div className="border-l border-[#E5E7EB] pl-3 min-w-0">
              <h3 className="text-sm font-semibold text-[#0F172A] leading-tight truncate">
                Editar recebimento · {companyProfile.shortName}
              </h3>
              <p className="text-[11px] text-[#64748B] mt-0.5 leading-tight truncate font-mono-code">
                ID: {selectedReceiptForEdit.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => !isSyncing && setSelectedReceiptForEdit(null)}
            className="text-[#64748B] hover:text-[#0F172A] p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-700 font-medium">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            {/* Data, Hora e Nota Fiscal */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                  Data
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="date"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                  Horário
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="time"
                    value={time}
                    onChange={e => setTime(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-slate-700 uppercase tracking-wider">
                    Nota Fiscal
                  </label>
                  {!invoiceAttachmentUrl && (
                    <button
                      type="button"
                      onClick={() => invoiceFileInputRef.current?.click()}
                      className="text-[10px] font-bold text-[#17365D] hover:text-[#0D213A] flex items-center gap-1 cursor-pointer bg-sky-50 hover:bg-sky-100 px-1.5 py-0.5 rounded transition-colors"
                    >
                      <Paperclip className="w-3 h-3 text-sky-700" />
                      <span>Anexar NF</span>
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Receipt className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Opcional (Ex: NF-e 884120)"
                    value={invoiceNumber}
                    onChange={e => setInvoiceNumber(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                  />
                </div>

                <input
                  ref={invoiceFileInputRef}
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={handleInvoiceUpload}
                  className="hidden"
                />

                {invoiceAttachmentUrl && (
                  <div className="mt-1.5 p-1.5 bg-sky-50 border border-sky-200 rounded-lg flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {invoiceAttachmentType === 'pdf' ? (
                        <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      )}
                      <span className="text-[10px] font-semibold text-slate-800 truncate block">
                        {invoiceAttachmentName || (invoiceAttachmentType === 'pdf' ? 'NF.pdf' : 'NF.jpg')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setPhotoModalData({
                            url: invoiceAttachmentUrl,
                            title: `Nota Fiscal: ${invoiceNumber || 'S/N'}`,
                            subtitle: invoiceAttachmentName || 'Anexo da Nota Fiscal',
                            isPdf: invoiceAttachmentType === 'pdf',
                            fileName: invoiceAttachmentName,
                            companyName: companyProfile.displayName
                          })
                        }
                        className="p-1 text-sky-700 hover:text-sky-900 cursor-pointer"
                        title="Ver documento"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveInvoice}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Remover anexo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Itens de Gás (Suporte Multi-Gás) */}
            <div className="space-y-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#17365D] uppercase tracking-wider">
                  Gases Recebidos ({computedItems.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="px-2.5 py-1 text-xs font-bold text-[#17365D] bg-white hover:bg-sky-50 border border-sky-200 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar gás</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {computedItems.map((line, idx) => (
                  <div
                    key={line.uid}
                    className="p-3 bg-white rounded-xl border border-slate-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#17365D]">Item #{idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-emerald-700 font-bold tabular-nums">
                          ×{line.factor} → {line.convertedQuantity}{' '}
                          {getConvertedUnitLabel(line.unit, line.factor)}
                        </span>
                        {computedItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(line.uid)}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Remover gás"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <select
                        value={line.selectedGasId}
                        onChange={e => handleLineGasChange(line.uid, e.target.value)}
                        className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                      >
                        {companyProfile.suppliers.map(supp => {
                          const gasList = companyProfile.gasCatalog.filter(g => g.supplier === supp);
                          if (gasList.length === 0) return null;
                          return (
                            <optgroup key={supp} label={supp}>
                              {gasList.map(g => (
                                <option key={g.id} value={g.id}>
                                  {g.fullName} {g.active === false ? '(Inativo)' : ''}
                                </option>
                              ))}
                            </optgroup>
                          );
                        })}
                        <option value="custom">Outro / Especificação Manual</option>
                      </select>

                      {line.selectedGasId === 'custom' && (
                        <input
                          type="text"
                          placeholder="Descrição completa do gás"
                          value={line.customGasFullName}
                          onChange={e =>
                            handleUpdateLine(line.uid, { customGasFullName: e.target.value })
                          }
                          className="mt-2 w-full p-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#17365D] outline-none font-medium text-slate-900"
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Fornecedor
                        </label>
                        <select
                          value={line.supplier}
                          onChange={e => handleUpdateLine(line.uid, { supplier: e.target.value })}
                          className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded-lg outline-none font-medium text-slate-900"
                        >
                          {companyProfile.suppliers.map(supp => (
                            <option key={supp} value={supp}>
                              {supp}
                            </option>
                          ))}
                          {line.supplier && !companyProfile.suppliers.includes(line.supplier) && (
                            <option value={line.supplier}>{line.supplier}</option>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Quantidade
                        </label>
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          value={line.quantity}
                          onChange={e =>
                            handleUpdateLine(line.uid, { quantity: e.target.value })
                          }
                          className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded-lg outline-none font-bold text-slate-900 font-mono"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Unidade
                        </label>
                        <select
                          value={line.unit}
                          onChange={e =>
                            handleUpdateLine(line.uid, { unit: e.target.value as UnitType })
                          }
                          className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded-lg outline-none font-medium text-slate-900"
                        >
                          {companyProfile.units.map(u => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                          {line.unit && !companyProfile.units.includes(line.unit) && (
                            <option value={line.unit}>{line.unit}</option>
                          )}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-2.5 bg-sky-50 border border-sky-200 rounded-lg flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-sky-700" />
                  <span className="font-semibold text-sky-900">
                    Total Convertido ({companyProfile.shortName}):
                  </span>
                </div>
                <span className="font-mono font-extrabold text-emerald-700 tabular-nums">
                  {totalConvertedSum}
                </span>
              </div>
            </div>

            {/* Setor e Responsável */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                  Setor Destino
                </label>
                <select
                  value={sector}
                  onChange={e => setSector(e.target.value as SectorType)}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                >
                  {companyProfile.sectors.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  {sector && !companyProfile.sectors.includes(sector) && (
                    <option value={sector}>{sector}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                  Responsável / Conferente
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={responsiblePerson}
                    onChange={e => setResponsiblePerson(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Conferência Binária */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider block">
                Conferência Física e Fiscal
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">
                    Conferência Quantidade
                  </label>
                  <select
                    value={quantityCheck}
                    onChange={e => setQuantityCheck(e.target.value as QuantityCheck)}
                    className="w-full p-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none font-medium"
                  >
                    <option value="Conforme">Conforme</option>
                    <option value="Não conforme">Não conforme</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">
                    Condição Embalagens
                  </label>
                  <select
                    value={packageCondition}
                    onChange={e => setPackageCondition(e.target.value as PackageCondition)}
                    className="w-full p-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none font-medium"
                  >
                    <option value="Conforme">Conforme</option>
                    <option value="Não conforme">Não conforme</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">
                    Documentação Fiscal
                  </label>
                  <select
                    value={docCheck}
                    onChange={e => setDocCheck(e.target.value as DocCheck)}
                    className="w-full p-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none font-medium"
                  >
                    <option value="Conforme">Conforme</option>
                    <option value="Não conforme">Não conforme</option>
                  </select>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between text-xs border-t border-slate-200">
                <span className="text-slate-600 font-semibold">Status Final:</span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    overallStatus === 'conforme' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {overallStatus === 'conforme' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  )}
                  <span>{overallStatus === 'conforme' ? 'Conforme' : 'Não conforme'}</span>
                </span>
              </div>
            </div>

            {/* Observações */}
            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                Observações
              </label>
              <textarea
                rows={2}
                value={observations}
                onChange={e => setObservations(e.target.value)}
                placeholder="Anotações de conferência, avarias ou justificativas..."
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900 resize-none"
              />
            </div>

            {/* Evidência Fotográfica */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Evidência Fotográfica
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-[#17365D] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Substituir Foto</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>

              {photoDataUrl ? (
                <div className="flex items-center gap-3">
                  <div
                    onClick={() =>
                      setPhotoModalData({
                        url: photoDataUrl,
                        title: computedItems.map(i => i.gasName).join(', '),
                        subtitle: `NF: ${invoiceNumber || 'Sem NF'} · ${date}`,
                        companyName: companyProfile.displayName
                      })
                    }
                    className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200 cursor-pointer group shadow-sm shrink-0"
                  >
                    <img
                      src={photoDataUrl}
                      alt="Miniatura"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                    />
                    <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                      <Camera className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">Foto anexada ao registro.</p>
                    <p className="text-[11px] text-slate-500">
                      Clique na miniatura para ampliar em tela cheia.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-400 italic">
                  Nenhuma foto anexada no momento.
                </div>
              )}
            </div>

            {/* Ações */}
            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => setSelectedReceiptForEdit(null)}
                className="h-9 px-4 text-xs font-medium text-[#64748B] hover:text-[#0F172A] bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={isSyncing}
                className="h-9 px-4 text-xs font-medium text-white bg-[#17375E] hover:bg-[#112B4B] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{isSyncing ? 'Salvando…' : 'Salvar alterações'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
