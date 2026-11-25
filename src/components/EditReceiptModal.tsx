import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { GAS_CATALOG, SECTORS, UNITS, calculateConversion, calculateOverallStatus, getConvertedUnitLabel } from '../data/constants';
import { GasItem, SectorType, UnitType, QuantityCheck, PackageCondition, DocCheck, OverallStatus } from '../types';
import { 
  X, 
  Save, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Calendar, 
  Receipt, 
  Building2, 
  User, 
  Flame, 
  Calculator, 
  Camera, 
  Upload,
  RefreshCw,
  Paperclip,
  FileText,
  Trash2,
  Eye,
  Image as ImageIcon
} from 'lucide-react';

export const EditReceiptModal: React.FC = () => {
  const { 
    selectedReceiptForEdit, 
    setSelectedReceiptForEdit, 
    updateReceipt, 
    isSyncing,
    setPhotoModalData
  } = useGasReceipts();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const invoiceFileInputRef = useRef<HTMLInputElement>(null);

  // Estados dos campos do formulário
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  
  // Anexo opcional da Nota Fiscal
  const [invoiceAttachmentUrl, setInvoiceAttachmentUrl] = useState('');
  const [invoiceAttachmentName, setInvoiceAttachmentName] = useState('');
  const [invoiceAttachmentType, setInvoiceAttachmentType] = useState<'pdf' | 'image'>('pdf');

  const [selectedGasCode, setSelectedGasCode] = useState('');
  const [customGasFullName, setCustomGasFullName] = useState('');
  const [supplier, setSupplier] = useState<'White Martins' | 'Messer' | 'Copa Energia'>('White Martins');
  const [quantity, setQuantity] = useState<number | string>(1);
  const [unit, setUnit] = useState<UnitType>('Cilindros');
  const [sector, setSector] = useState<SectorType>('Criogenia');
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
      
      const matchedGas = GAS_CATALOG.find(g => g.code === r.gasCode || g.fullName === r.gasFullName);
      if (matchedGas) {
        setSelectedGasCode(matchedGas.code);
        setCustomGasFullName(matchedGas.fullName);
      } else {
        setSelectedGasCode('custom');
        setCustomGasFullName(r.gasFullName);
      }
      
      setSupplier(r.supplier);
      setQuantity(r.quantity);
      setUnit(r.unit);
      setSector(r.sector);
      setResponsiblePerson(r.responsiblePerson);
      setQuantityCheck(r.quantityCheck);
      setPackageCondition(r.packageCondition);
      setDocCheck(r.docCheck);
      setOverallStatus(r.overallStatus);
      setObservations(r.observations || '');
      setPhotoDataUrl(r.photoDataUrl || '');
      setErrorMessage('');
    }
  }, [selectedReceiptForEdit]);

  // Atualizar gás selecionado
  const handleGasChange = (code: string) => {
    setSelectedGasCode(code);
    const gas = GAS_CATALOG.find(g => g.code === code);
    if (gas) {
      setCustomGasFullName(gas.fullName);
      setSupplier(gas.supplier);
      setUnit(gas.defaultUnit);
    }
  };

  // Cálculo reativo de conversão volumétrica
  const conversion = useMemo(() => {
    const qtyNum = Number(quantity) || 0;
    return calculateConversion(customGasFullName, unit, qtyNum);
  }, [customGasFullName, unit, quantity]);

  // Recalcular status de conformidade automaticamente ao alterar a tríade
  useEffect(() => {
    const calculated = calculateOverallStatus(quantityCheck, packageCondition, docCheck);
    setOverallStatus(calculated);
  }, [quantityCheck, packageCondition, docCheck]);

  if (!selectedReceiptForEdit) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMessage('A foto deve ter no máximo 5MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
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
      reader.onload = (event) => {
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

    if (!customGasFullName.trim()) {
      setErrorMessage('Selecione ou informe o gás recebido.');
      return;
    }

    const qtyNum = Number(quantity);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      setErrorMessage('A quantidade deve ser um número maior que zero.');
      return;
    }

    if (!responsiblePerson.trim()) {
      setErrorMessage('Informe o nome do conferente/responsável.');
      return;
    }

    const matchedGas = GAS_CATALOG.find(g => g.fullName === customGasFullName || g.code === selectedGasCode);
    const gasCode = matchedGas ? matchedGas.code : (selectedReceiptForEdit.gasCode || 'GAS');
    const gasName = matchedGas ? matchedGas.name : customGasFullName;

    const finalInvoice = invoiceNumber.trim() || 'Sem NF';
    const dateTime = `${date}T${time || '00:00'}:00`;

    await updateReceipt(selectedReceiptForEdit.id, {
      date,
      time: time || selectedReceiptForEdit.time,
      dateTime,
      invoiceNumber: finalInvoice,
      gasCode,
      gasName,
      gasFullName: customGasFullName,
      supplier,
      quantity: qtyNum,
      unit,
      conversionFactor: conversion.factor,
      convertedQuantity: conversion.convertedQuantity,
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
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6 flex min-h-full items-center justify-center animate-fade-in"
      onClick={() => !isSyncing && setSelectedReceiptForEdit(null)}
    >
      <div 
        className="relative bg-white rounded-2xl border border-[#E2E8F0] max-w-2xl w-full my-auto overflow-hidden animate-scale-up flex flex-col max-h-[92vh]"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Limpo */}
        <div className="bg-white p-4 sm:p-5 border-b border-[#E2E8F0] relative shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-3 pr-8 min-w-0">
            <img 
              src="/assets/aistudio/logo_6bc9fbd0.png" 
              alt="EGSA Logo" 
              className="h-6 w-auto object-contain shrink-0" 
            />
            <div className="border-l border-[#E5E7EB] pl-3 min-w-0">
              <h3 className="text-sm font-semibold text-[#0F172A] leading-tight truncate">
                Editar recebimento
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

        {/* Formulário com Scroll Suave */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-700 font-medium">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            
            {/* Linha 1: Data, Hora e Nota Fiscal */}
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
                    onChange={(e) => setDate(e.target.value)}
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
                    onChange={(e) => setTime(e.target.value)}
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
                      title="Anexar arquivo PDF ou foto da NF"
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
                    onChange={(e) => setInvoiceNumber(e.target.value)}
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
                        onClick={() => setPhotoModalData({
                          url: invoiceAttachmentUrl,
                          title: `Nota Fiscal: ${invoiceNumber || 'S/N'}`,
                          subtitle: invoiceAttachmentName || 'Anexo da Nota Fiscal',
                          isPdf: invoiceAttachmentType === 'pdf',
                          fileName: invoiceAttachmentName
                        })}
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

            {/* Linha 2: Gás Homologado do Catálogo */}
            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                Gás Homologado (Catálogo EGSA)
              </label>
              <select
                value={selectedGasCode}
                onChange={(e) => handleGasChange(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
              >
                <optgroup label="White Martins">
                  {GAS_CATALOG.filter(g => g.supplier === 'White Martins').map(g => (
                    <option key={g.code} value={g.code}>
                      {g.fullName}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Messer">
                  {GAS_CATALOG.filter(g => g.supplier === 'Messer').map(g => (
                    <option key={g.code} value={g.code}>
                      {g.fullName}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Copa Energia">
                  {GAS_CATALOG.filter(g => g.supplier === 'Copa Energia').map(g => (
                    <option key={g.code} value={g.code}>
                      {g.fullName}
                    </option>
                  ))}
                </optgroup>
                <option value="custom">Outro / Especificação Manual</option>
              </select>

              {selectedGasCode === 'custom' && (
                <input
                  type="text"
                  placeholder="Descrição completa do gás"
                  value={customGasFullName}
                  onChange={(e) => setCustomGasFullName(e.target.value)}
                  className="mt-2 w-full p-2 text-xs bg-white border border-slate-300 rounded-xl focus:border-[#17365D] outline-none font-medium text-slate-900"
                />
              )}
            </div>

            {/* Linha 3: Fornecedor, Quantidade e Unidade */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                  Fornecedor
                </label>
                <select
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value as any)}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                >
                  <option value="White Martins">White Martins</option>
                  <option value="Messer">Messer</option>
                  <option value="Copa Energia">Copa Energia</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                  Quantidade Original
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-bold text-slate-900 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                  Unidade
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as UnitType)}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                >
                  {UNITS.map(u => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Caixa de Conversão Automática */}
            <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-sky-700" />
                <span className="font-semibold text-sky-900">Conversão Automática EGSA:</span>
              </div>
              <div className="font-mono text-slate-800">
                Fator: <span className="font-bold">×{conversion.factor}</span> → Total:{' '}
                <span className="font-extrabold text-emerald-700">{conversion.convertedQuantity} {getConvertedUnitLabel(unit, conversion.factor)}</span>
              </div>
            </div>

            {/* Linha 4: Setor de Destino e Responsável */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                  Setor Destino
                </label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value as SectorType)}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                >
                  {SECTORS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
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
                    onChange={(e) => setResponsiblePerson(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Linha 5: Tríade de Conformidade */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider block">
                Tríade de Conformidade Física e Fiscal
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Conferência Quantidade</label>
                  <select
                    value={quantityCheck}
                    onChange={(e) => setQuantityCheck(e.target.value as QuantityCheck)}
                    className="w-full p-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none font-medium"
                  >
                    <option value="Conforme">Conforme</option>
                    <option value="Com divergência">Com divergência</option>
                    <option value="Pendente">Pendente</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Condição Embalagens</label>
                  <select
                    value={packageCondition}
                    onChange={(e) => setPackageCondition(e.target.value as PackageCondition)}
                    className="w-full p-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none font-medium"
                  >
                    <option value="Conforme">Conforme</option>
                    <option value="Não conforme">Não conforme (Com avaria)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Documentação Fiscal</label>
                  <select
                    value={docCheck}
                    onChange={(e) => setDocCheck(e.target.value as DocCheck)}
                    className="w-full p-1.5 text-xs bg-white border border-slate-300 rounded-lg outline-none font-medium"
                  >
                    <option value="Conforme">Conforme</option>
                    <option value="Com divergência">Com divergência</option>
                    <option value="Pendente">Pendente</option>
                  </select>
                </div>
              </div>

              {/* Status Geral Resultante */}
              <div className="pt-1 flex items-center justify-between text-xs border-t border-slate-200">
                <span className="text-slate-600 font-semibold">Status de Conformidade Final:</span>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  overallStatus === 'conforme'
                    ? 'bg-emerald-100 text-emerald-800'
                    : overallStatus === 'divergencia'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {overallStatus === 'conforme' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  {overallStatus === 'divergencia' && <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
                  {overallStatus === 'pendente' && <Clock className="w-3.5 h-3.5 text-amber-600" />}
                  <span>{overallStatus === 'conforme' ? 'Conforme' : overallStatus === 'divergencia' ? 'Divergência' : 'Pendente'}</span>
                </span>
              </div>
            </div>

            {/* Linha 6: Observações */}
            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1 uppercase tracking-wider">
                Observações
              </label>
              <textarea
                rows={2}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Anotações de conferência, avarias ou justificativas de retificação..."
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-900 resize-none"
              />
            </div>

            {/* Linha 7: Evidência Fotográfica */}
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
                    onClick={() => setPhotoModalData({
                      url: photoDataUrl,
                      title: customGasFullName,
                      subtitle: `NF: ${invoiceNumber || 'Sem NF'} · ${date}`
                    })}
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
                    <p className="text-[11px] text-slate-500">Clique na miniatura para ampliar em tela cheia.</p>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-400 italic">
                  Nenhuma foto anexada no momento.
                </div>
              )}
            </div>

            {/* Ações do Formulário */}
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
