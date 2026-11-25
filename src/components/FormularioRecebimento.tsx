import React, { useState, useEffect, useRef } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { GAS_CATALOG, SECTORS, UNITS, calculateConversion, calculateOverallStatus } from '../data/constants';
import { UnitType, SectorType, QuantityCheck, PackageCondition, DocCheck, GasItem } from '../types';
import { CameraCaptureModal } from './CameraCaptureModal';
import { SaveSuccessAnimationModal } from './SaveSuccessAnimationModal';
import { applyWatermark } from '../utils/watermark';
import { 
  Camera, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  FileCheck2, 
  Save, 
  Flame, 
  Building2, 
  UserCheck, 
  ReceiptText,
  Calculator,
  ArrowRight,
  Image as ImageIcon,
  Paperclip,
  FileText,
  Eye,
  FolderOpen,
  Sparkles,
  RefreshCw,
  Check,
  X,
  Calendar,
  Clock,
  Plus,
  Minus,
  CheckCircle,
  Loader2
} from 'lucide-react';

export const FormularioRecebimento: React.FC = () => {
  const { addReceipt, setActiveTab, isMasterAuthenticated, openMasterLoginModal, setPhotoModalData } = useGasReceipts();

  const DRAFT_STORAGE_KEY = 'egsa_receipt_form_draft_v3';

  // Refs
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const invoiceFileInputRef = useRef<HTMLInputElement>(null);

  // Datas padrão
  const now = new Date();
  const defaultDate = now.toISOString().slice(0, 10);
  const defaultTime = now.toTimeString().slice(0, 5);

  // Estados dos campos
  const [date, setDate] = useState<string>(defaultDate);
  const [time, setTime] = useState<string>(defaultTime);
  const [selectedGas, setSelectedGas] = useState<GasItem | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');

  // Anexo de Nota Fiscal (PDF ou Imagem)
  const [invoiceAttachmentUrl, setInvoiceAttachmentUrl] = useState<string>('');
  const [invoiceAttachmentName, setInvoiceAttachmentName] = useState<string>('');
  const [invoiceAttachmentType, setInvoiceAttachmentType] = useState<'pdf' | 'image'>('pdf');
  const [isOcrProcessing, setIsOcrProcessing] = useState<boolean>(false);
  const [ocrMessage, setOcrMessage] = useState<string | null>(null);

  const [quantity, setQuantity] = useState<number | ''>(1);
  const [unit, setUnit] = useState<UnitType>('Cilindros');
  const [sector, setSector] = useState<SectorType>('Montagem Final');
  const [responsiblePerson, setResponsiblePerson] = useState<string>('');
  
  // Status de conferência
  const [quantityCheck, setQuantityCheck] = useState<QuantityCheck>('Conforme');
  const [packageCondition, setPackageCondition] = useState<PackageCondition>('Conforme');
  const [docCheck, setDocCheck] = useState<DocCheck>('Conforme');
  
  const [observations, setObservations] = useState<string>('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [isProcessingGallery, setIsProcessingGallery] = useState<boolean>(false);
  
  // Modais e Estados de Salvamento (Salvando, Sucesso, Erro)
  const [isCameraModalOpen, setIsCameraModalOpen] = useState<boolean>(false);
  const [isSuccessAnimOpen, setIsSuccessAnimOpen] = useState<boolean>(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);
  const [savedReceiptSummary, setSavedReceiptSummary] = useState<string | null>(null);

  // Restore rascunho
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (d.date) setDate(d.date);
        if (d.time) setTime(d.time);
        if (d.selectedGasId) {
          const found = GAS_CATALOG.find(g => g.id === d.selectedGasId);
          if (found) setSelectedGas(found);
        }
        if (d.invoiceNumber !== undefined) setInvoiceNumber(d.invoiceNumber);
        if (d.invoiceAttachmentUrl) setInvoiceAttachmentUrl(d.invoiceAttachmentUrl);
        if (d.invoiceAttachmentName) setInvoiceAttachmentName(d.invoiceAttachmentName);
        if (d.invoiceAttachmentType) setInvoiceAttachmentType(d.invoiceAttachmentType);
        if (d.quantity !== undefined && d.quantity !== '') setQuantity(d.quantity);
        if (d.unit) setUnit(d.unit);
        if (d.sector) setSector(d.sector);
        if (d.responsiblePerson !== undefined) setResponsiblePerson(d.responsiblePerson);
        if (d.quantityCheck) setQuantityCheck(d.quantityCheck);
        if (d.packageCondition) setPackageCondition(d.packageCondition);
        if (d.docCheck) setDocCheck(d.docCheck);
        if (d.observations !== undefined) setObservations(d.observations);
        if (d.photoDataUrl) setPhotoDataUrl(d.photoDataUrl);
      }
    } catch {
      // Ignorar
    }
  }, []);

  // Save rascunho
  useEffect(() => {
    if (saveState === 'success' || saveState === 'saving') return;
    try {
      const draft = {
        date,
        time,
        selectedGasId: selectedGas?.id || '',
        invoiceNumber,
        invoiceAttachmentUrl,
        invoiceAttachmentName,
        invoiceAttachmentType,
        quantity,
        unit,
        sector,
        responsiblePerson,
        quantityCheck,
        packageCondition,
        docCheck,
        observations,
        photoDataUrl
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignorar
    }
  }, [
    date,
    time,
    selectedGas,
    invoiceNumber,
    invoiceAttachmentUrl,
    invoiceAttachmentName,
    invoiceAttachmentType,
    quantity,
    unit,
    sector,
    responsiblePerson,
    quantityCheck,
    packageCondition,
    docCheck,
    observations,
    photoDataUrl,
    saveState
  ]);

  // VALIDAÇÕES INLINE EM TEMPO REAL
  const isQuantityValid = quantity !== '' && Number(quantity) > 0;
  const isInvoiceValid = invoiceNumber.trim() === '' || /^[\w\d\s./-]{2,20}$/i.test(invoiceNumber.trim());

  // Executar OCR no documento de NF
  const processOcrForInvoice = async (fileDataUrl: string, fileName: string) => {
    setIsOcrProcessing(true);
    setOcrMessage('Identificando número da Nota Fiscal via OCR...');

    try {
      const res = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileDataUrl, fileName })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.invoiceNumber && data.invoiceNumber.trim()) {
          const detected = data.invoiceNumber.trim();
          if (!invoiceNumber.trim()) {
            setInvoiceNumber(detected);
            setOcrMessage(`Número da NF identificado via OCR: ${detected}`);
          } else {
            setOcrMessage(`OCR detectou NF: ${detected} (campo mantido como "${invoiceNumber}")`);
          }
        } else {
          setOcrMessage('Documento anexado. Verifique e digite o número da NF se necessário.');
        }
      } else {
        const nameMatch = fileName.match(/\d{4,9}/);
        if (nameMatch && !invoiceNumber.trim()) {
          setInvoiceNumber(nameMatch[0]);
          setOcrMessage(`Número extraído do arquivo: ${nameMatch[0]}`);
        } else {
          setOcrMessage('Documento da NF anexado com sucesso.');
        }
      }
    } catch {
      const nameMatch = fileName.match(/\d{4,9}/);
      if (nameMatch && !invoiceNumber.trim()) {
        setInvoiceNumber(nameMatch[0]);
        setOcrMessage(`Número extraído do arquivo: ${nameMatch[0]}`);
      } else {
        setOcrMessage('Documento da NF anexado.');
      }
    } finally {
      setIsOcrProcessing(false);
      setTimeout(() => setOcrMessage(null), 6000);
    }
  };

  // Handler para foto da galeria do pátio
  const handleGalleryPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 8MB.');
      if (e.target) e.target.value = '';
      return;
    }

    try {
      setIsProcessingGallery(true);
      const watermarked = await applyWatermark(file, {
        invoiceNumber: invoiceNumber.trim() || undefined,
        gasName: selectedGas?.name,
        responsiblePerson: responsiblePerson.trim() || undefined,
        customDateTime: `${date}T${time}:00`
      });
      setPhotoDataUrl(watermarked);
    } catch (err) {
      console.error('Erro ao carregar imagem:', err);
    } finally {
      setIsProcessingGallery(false);
      if (e.target) e.target.value = '';
    }
  };

  // Handler para anexo da NF
  const handleInvoiceFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('O arquivo da NF deve ter no máximo 5MB.');
      if (e.target) e.target.value = '';
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const type: 'pdf' | 'image' = isPdf ? 'pdf' : 'image';

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const dataUrl = event.target.result as string;
        setInvoiceAttachmentUrl(dataUrl);
        setInvoiceAttachmentName(file.name);
        setInvoiceAttachmentType(type);

        processOcrForInvoice(dataUrl, file.name);
      }
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  const handleRemoveInvoiceAttachment = () => {
    setInvoiceAttachmentUrl('');
    setInvoiceAttachmentName('');
  };

  // Resetar campos para novo recebimento
  const resetFormFields = () => {
    setSelectedGas(null);
    setInvoiceNumber('');
    setInvoiceAttachmentUrl('');
    setInvoiceAttachmentName('');
    setQuantity(1);
    setObservations('');
    setPhotoDataUrl('');
    setQuantityCheck('Conforme');
    setPackageCondition('Conforme');
    setDocCheck('Conforme');
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignorar
    }
  };

  const handleGasChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gasId = e.target.value;
    const found = GAS_CATALOG.find(g => g.id === gasId) || null;
    setSelectedGas(found);
    if (found) {
      setUnit(found.defaultUnit);
    }
  };

  const conversion = calculateConversion(
    selectedGas?.fullName || '',
    unit,
    Number(quantity) || 0
  );

  const overallStatus = calculateOverallStatus(quantityCheck, packageCondition, docCheck);

  // Submissão do formulário com animação dinâmica e reset automático
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveErrorMessage(null);

    if (!selectedGas) {
      setSaveErrorMessage('Selecione o tipo de gás entregue.');
      return;
    }

    if (!isQuantityValid) {
      setSaveErrorMessage('Informe uma quantidade válida e maior que zero.');
      return;
    }

    if (!responsiblePerson.trim()) {
      setSaveErrorMessage('Informe o nome do responsável pelo recebimento.');
      return;
    }

    try {
      setSaveState('saving');
      setIsSuccessAnimOpen(true);
      const dateTime = `${date}T${time}:00`;
      const finalInvoice = invoiceNumber.trim() || 'Sem NF';
      const summary = `${selectedGas.name} - ${quantity} ${unit} (NF: ${finalInvoice})`;

      await addReceipt({
        dateTime,
        date,
        time,
        gasCode: selectedGas.code,
        gasName: selectedGas.name,
        gasFullName: selectedGas.fullName,
        supplier: selectedGas.supplier,
        invoiceNumber: finalInvoice,
        quantity: Number(quantity),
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

      // Gravação confirmada com sucesso: salvar resumo e resetar formulário imediatamente para evitar duplicidade!
      setSavedReceiptSummary(summary);
      setSaveState('success');
      resetFormFields();

      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (err: any) {
      console.error('Erro ao salvar:', err);
      setIsSuccessAnimOpen(false);
      setSaveState('error');
      setSaveErrorMessage('Ocorreu uma falha ao salvar no banco de dados. Tente novamente.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6 px-4 sm:px-6">
      
      {/* Banner de Sucesso com Animação Dinâmica e Reset Automático */}
      {saveState === 'success' && (
        <div className="mb-6 p-6 bg-gradient-to-r from-emerald-900 to-[#17365D] text-white rounded-2xl shadow-xl border border-emerald-500/40 animate-scale-up space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-lg animate-bounce">
              <CheckCircle className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-lg font-bold text-white tracking-tight">Recebimento salvo com sucesso!</h3>
              <p className="text-xs text-emerald-200">
                O registro foi gravado no banco de dados. O formulário foi reiniciado para evitar envios duplicados.
              </p>
              {savedReceiptSummary && (
                <span className="text-[11px] text-sky-200 font-mono block pt-1">
                  Último salvo: {savedReceiptSummary}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/15">
            <button
              onClick={() => setSaveState('idle')}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow transition-all flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Pronto para novo recebimento</span>
            </button>

            <button
              onClick={() => {
                if (isMasterAuthenticated) {
                  setActiveTab('dashboard');
                } else {
                  openMasterLoginModal('dashboard');
                }
              }}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span>Ver no Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Estado: Erro de Salvamento */}
      {(saveState === 'error' || saveErrorMessage) && saveState !== 'success' && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-300 rounded-2xl text-rose-900 flex items-center justify-between gap-3 shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="text-xs font-semibold">{saveErrorMessage || 'Não foi possível salvar o registro. Tente novamente.'}</span>
          </div>
          <button
            onClick={() => setSaveErrorMessage(null)}
            className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Card do Formulário */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
        
        {/* Overlay de Animação de Salvamento */}
        {saveState === 'saving' && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm z-30 flex flex-col items-center justify-center text-white space-y-3 animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-[#17365D] border border-sky-400/40 flex items-center justify-center shadow-2xl">
              <Loader2 className="w-7 h-7 text-sky-400 animate-spin" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-white">Salvando Recebimento...</h3>
              <p className="text-xs text-slate-300">Gravando e sincronizando dados no banco de dados</p>
            </div>
          </div>
        )}

        {/* Topo do Formulário */}
        <div className="bg-[#17365D] text-white p-5 sm:p-6 border-b border-[#0D213A] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="/assets/aistudio/logo_6bc9fbd0.png" 
              alt="EGSA Logo" 
              className="h-8 sm:h-10 w-auto object-contain shrink-0" 
            />
            <div className="border-l border-white/20 pl-3">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                Formulário de Recebimento
              </h2>
              <span className="text-[11px] text-sky-200 block">
                Controle de Pátio EGSA
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-300 block">Conformidade:</span>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded ${
              overallStatus === 'conforme'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : overallStatus === 'divergencia'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
            }`}>
              {overallStatus === 'conforme' ? 'Conforme' : overallStatus === 'divergencia' ? 'Divergência' : 'Pendente'}
            </span>
          </div>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-6">
          
          {/* Seção 1: Identificação de Entrada (Data, Horário e Nota Fiscal) */}
          <div className="p-4 sm:p-5 bg-slate-50/80 rounded-2xl border border-slate-200/90 space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#17365D]/10 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4 text-[#17365D]" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[#17365D] uppercase tracking-wider">
                    Data, Horário & Documentação
                  </h3>
                  <p className="text-[11px] text-slate-500 hidden sm:block">
                    Registro operacional de entrada e conferência fiscal
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-md border border-slate-200 shadow-2xs">
                Campos Obrigatórios *
              </span>
            </div>

            {/* Layout em Grid 1x2 Responsivo: Data e Horário (#formulario-data-horario) */}
            <div id="formulario-data-horario" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 items-start w-full max-w-full min-w-0 box-border">
              
              {/* 1. Data do Recebimento */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs space-y-2.5 w-full max-w-full min-w-0 box-border overflow-hidden">
                {/* Título e Botão Auxiliar */}
                <div className="flex items-center justify-between gap-2 w-full min-w-0 min-h-[28px]">
                  <label htmlFor="input-data-recebimento" className="text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer truncate min-w-0 select-none">
                    <Calendar className="w-4 h-4 text-sky-700 shrink-0" />
                    <span className="truncate">Data do Recebimento</span>
                    <span className="text-rose-500 font-bold shrink-0">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setDate(new Date().toISOString().slice(0, 10))}
                    className="text-xs font-bold text-[#17365D] hover:text-[#0D213A] flex items-center gap-1 cursor-pointer bg-sky-50 hover:bg-sky-100 border border-sky-200/80 px-2.5 py-1 rounded-lg transition-all active:scale-95 touch-manipulation shrink-0 whitespace-nowrap leading-none"
                    title="Definir automaticamente para a data de hoje"
                  >
                    Hoje
                  </button>
                </div>

                {/* Input Idêntico à NF em Dimensões, Alinhamento Interno e Contenção Estrita */}
                <div className="relative w-full max-w-full min-w-0 overflow-hidden rounded-xl box-border">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    id="input-data-recebimento"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      maxWidth: '100%',
                      minWidth: 0,
                      boxSizing: 'border-box',
                      WebkitAppearance: 'none',
                      MozAppearance: 'none',
                      appearance: 'none',
                      display: 'block',
                      height: '48px',
                      minHeight: '48px',
                      maxHeight: '48px',
                      paddingTop: 0,
                      paddingBottom: 0,
                      colorScheme: 'light'
                    }}
                    className="w-full max-w-full h-12 pl-10 pr-3.5 text-base font-mono font-semibold bg-slate-50/40 hover:bg-white focus:bg-white border border-slate-300 rounded-xl focus:border-[#17365D] focus:ring-2 focus:ring-sky-500/20 outline-none transition-all shadow-2xs cursor-pointer touch-manipulation box-border block appearance-none"
                  />
                </div>

                {/* Textos Informativos e Indicadores Inferiores */}
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-0.5 w-full min-w-0">
                  <span className="truncate min-w-0">Formato: DD/MM/AAAA</span>
                  {date ? (
                    <span className="text-sky-700 font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      Definido
                    </span>
                  ) : (
                    <span className="text-amber-600 font-medium shrink-0 whitespace-nowrap">Selecione</span>
                  )}
                </div>
              </div>

              {/* 2. Horário da Entrega */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs space-y-2.5 w-full max-w-full min-w-0 box-border overflow-hidden">
                {/* Título e Botão Auxiliar */}
                <div className="flex items-center justify-between gap-2 w-full min-w-0 min-h-[28px]">
                  <label htmlFor="input-horario-entrega" className="text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer truncate min-w-0 select-none">
                    <Clock className="w-4 h-4 text-sky-700 shrink-0" />
                    <span className="truncate">Horário da Entrega</span>
                    <span className="text-rose-500 font-bold shrink-0">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setTime(new Date().toTimeString().slice(0, 5))}
                    className="text-xs font-bold text-[#17365D] hover:text-[#0D213A] flex items-center gap-1 cursor-pointer bg-sky-50 hover:bg-sky-100 border border-sky-200/80 px-2.5 py-1 rounded-lg transition-all active:scale-95 touch-manipulation shrink-0 whitespace-nowrap leading-none"
                    title="Definir automaticamente para o horário atual"
                  >
                    Agora
                  </button>
                </div>

                {/* Input Idêntico à NF em Dimensões, Alinhamento Interno e Contenção Estrita */}
                <div className="relative w-full max-w-full min-w-0 overflow-hidden rounded-xl box-border">
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    id="input-horario-entrega"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      maxWidth: '100%',
                      minWidth: 0,
                      boxSizing: 'border-box',
                      WebkitAppearance: 'none',
                      MozAppearance: 'none',
                      appearance: 'none',
                      display: 'block',
                      height: '48px',
                      minHeight: '48px',
                      maxHeight: '48px',
                      paddingTop: 0,
                      paddingBottom: 0,
                      colorScheme: 'light'
                    }}
                    className="w-full max-w-full h-12 pl-10 pr-3.5 text-base font-mono font-semibold bg-slate-50/40 hover:bg-white focus:bg-white border border-slate-300 rounded-xl focus:border-[#17365D] focus:ring-2 focus:ring-sky-500/20 outline-none transition-all shadow-2xs cursor-pointer touch-manipulation box-border block appearance-none"
                  />
                </div>

                {/* Textos Informativos e Indicadores Inferiores */}
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-0.5 w-full min-w-0">
                  <span className="truncate min-w-0">Horário operacional (24h)</span>
                  {time ? (
                    <span className="text-sky-700 font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      {time}h
                    </span>
                  ) : (
                    <span className="text-amber-600 font-medium shrink-0 whitespace-nowrap">Informe</span>
                  )}
                </div>
              </div>

            </div>

            {/* 3. Número da Nota Fiscal (NF) & OCR Attachment */}
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs space-y-2.5 w-full max-w-full min-w-0 box-border overflow-hidden">
              <div className="flex items-center justify-between flex-wrap gap-2 min-h-[28px]">
                <label htmlFor="input-numero-nf" className="text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer truncate min-w-0 select-none">
                  <ReceiptText className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="truncate">Número da Nota Fiscal (NF)</span>
                  <span className="text-slate-400 font-normal text-[11px] shrink-0">(Opcional)</span>
                </label>

                {!invoiceAttachmentUrl && (
                  <button
                    type="button"
                    onClick={() => invoiceFileInputRef.current?.click()}
                    className="text-xs font-bold text-[#17365D] hover:text-[#0D213A] flex items-center gap-1.5 cursor-pointer bg-sky-50 hover:bg-sky-100 border border-sky-200/80 px-3 py-1.5 rounded-lg transition-all active:scale-95 touch-manipulation shrink-0"
                    title="Anexar PDF ou foto da NF para extração automática via OCR"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-sky-700" />
                    <span>Anexar NF (OCR)</span>
                  </button>
                )}
              </div>

              <div className="relative w-full max-w-full min-w-0 overflow-hidden rounded-xl box-border">
                <ReceiptText className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                <input
                  id="input-numero-nf"
                  type="text"
                  placeholder="Ex: 884120 ou deixe em branco"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  style={{
                    width: '100%',
                    maxWidth: '100%',
                    minWidth: 0,
                    boxSizing: 'border-box',
                    display: 'block',
                    height: '48px',
                    minHeight: '48px',
                    maxHeight: '48px'
                  }}
                  className={`w-full max-w-full h-12 pl-10 pr-9 text-base font-mono font-semibold bg-slate-50/40 hover:bg-white focus:bg-white border rounded-xl outline-none transition-all shadow-2xs box-border block ${
                    !isInvoiceValid 
                      ? 'border-rose-400 bg-rose-50/30 text-rose-900 focus:border-rose-600' 
                      : invoiceNumber.trim() 
                      ? 'border-emerald-500 bg-emerald-50/20 text-slate-900 focus:border-emerald-600' 
                      : 'border-slate-300 focus:border-[#17365D] focus:ring-2 focus:ring-sky-500/20'
                  }`}
                />

                {invoiceNumber.trim() && isInvoiceValid && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>

              {invoiceNumber.trim() && !isInvoiceValid && (
                <span className="text-[11px] text-rose-600 block font-medium">
                  Formato de NF com caracteres incomuns.
                </span>
              )}
              {invoiceNumber.trim() && isInvoiceValid && (
                <span className="text-[11px] text-emerald-600 block font-medium">
                  Número de NF válido e verificado.
                </span>
              )}
            </div>

            <input
              ref={invoiceFileInputRef}
              type="file"
              accept="application/pdf,image/*"
              onChange={handleInvoiceFileSelect}
              className="hidden"
            />

            {isOcrProcessing && (
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl flex items-center gap-2 text-xs text-sky-800 animate-pulse">
                <Sparkles className="w-3.5 h-3.5 text-sky-600 animate-spin" />
                <span>Lendo Nota Fiscal via OCR...</span>
              </div>
            )}

            {ocrMessage && !isOcrProcessing && (
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-900 flex items-center justify-between">
                <span>{ocrMessage}</span>
                <button type="button" onClick={() => setOcrMessage(null)} className="text-sky-600 hover:text-sky-900 p-1">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {invoiceAttachmentUrl && (
              <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-xl flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  {invoiceAttachmentType === 'pdf' ? (
                    <div className="p-2 bg-rose-100 text-rose-700 rounded-lg shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="p-2 bg-sky-100 text-sky-700 rounded-lg shrink-0">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800 truncate block text-xs">
                      {invoiceAttachmentName || 'Nota_Fiscal'}
                    </span>
                    <span className="text-[10px] text-slate-500 block uppercase">
                      {invoiceAttachmentType === 'pdf' ? 'Documento PDF' : 'Imagem'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPhotoModalData({
                      url: invoiceAttachmentUrl,
                      title: `Nota Fiscal ${invoiceNumber ? `(${invoiceNumber})` : ''}`,
                      subtitle: invoiceAttachmentName || 'Documento Anexado',
                      isPdf: invoiceAttachmentType === 'pdf',
                      fileName: invoiceAttachmentName
                    })}
                    className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-sky-700" />
                    <span>Ver</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveInvoiceAttachment}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                    title="Remover anexo da NF"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* Seção 2: Seleção do Gás */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50/80 rounded-xl border border-slate-200">
            
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tipo de Gás <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedGas?.id || ''}
                onChange={handleGasChange}
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#17365D] outline-none font-medium text-slate-800 transition-all"
              >
                <option value="">Selecione o gás entregue...</option>
                <optgroup label="White Martins">
                  {GAS_CATALOG.filter(g => g.supplier === 'White Martins').map(g => (
                    <option key={g.id} value={g.id}>
                      {g.fullName}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Messer">
                  {GAS_CATALOG.filter(g => g.supplier === 'Messer').map(g => (
                    <option key={g.id} value={g.id}>
                      {g.fullName}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Copa Energia">
                  {GAS_CATALOG.filter(g => g.supplier === 'Copa Energia').map(g => (
                    <option key={g.id} value={g.id}>
                      {g.fullName}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Fornecedor Homologado
              </label>
              <div className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-200/80 border border-slate-300 rounded-lg text-slate-700 text-sm font-bold min-h-[42px]">
                <Flame className="w-4 h-4 text-orange-500 shrink-0" />
                <span className="truncate">
                  {selectedGas ? selectedGas.supplier : 'Aguardando seleção...'}
                </span>
              </div>
            </div>

          </div>

          {/* Seção 3: Quantidade e Conversão */}
          <div className="p-4 bg-sky-50/40 rounded-xl border border-sky-100">
            <div className="flex items-center gap-2 mb-3">
              <Calculator className="w-4 h-4 text-[#17365D]" />
              <span className="text-xs font-semibold text-[#17365D] uppercase tracking-wider">
                Quantidade e Conversão
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-start">
              
              <div className="sm:col-span-1 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    Quantidade <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">Unid. Recebidas</span>
                </div>

                {/* Campo Numérico com Steppers Grandes para Toque no Celular */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQuantity(prev => Math.max(1, (Number(prev) || 1) - 1))}
                    className="w-11 h-12 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-700 shadow-2xs font-bold text-lg shrink-0 cursor-pointer"
                    title="Diminuir quantidade (-1)"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <div className="relative flex-1 min-w-0">
                    <input
                      type="number"
                      min="0.1"
                      step="any"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      required
                      className={`w-full px-3 py-3 text-center text-lg sm:text-xl font-bold font-mono tabular-nums rounded-xl outline-none transition-all min-h-[48px] ${
                        !isQuantityValid
                          ? 'border-2 border-rose-500 bg-rose-50/50 text-rose-900 focus:border-rose-600'
                          : 'border-2 border-emerald-500 bg-white text-slate-900 focus:border-emerald-600'
                      }`}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setQuantity(prev => (Number(prev) || 0) + 1)}
                    className="w-11 h-12 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-700 shadow-2xs font-bold text-lg shrink-0 cursor-pointer"
                    title="Aumentar quantidade (+1)"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Chips de Lotes Rápidos para Operação com Uma Mão no Pátio */}
                <div className="flex items-center gap-1 pt-0.5 overflow-x-auto pb-1 scrollbar-none">
                  <span className="text-[10px] text-slate-400 font-medium shrink-0 mr-0.5">Lotes:</span>
                  {[1, 2, 4, 6, 8, 12, 16].map(val => (
                    <button
                      type="button"
                      key={val}
                      onClick={() => setQuantity(val)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition-all shrink-0 cursor-pointer active:scale-95 ${
                        Number(quantity) === val
                          ? 'bg-[#17365D] text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>

                {!isQuantityValid ? (
                  <span className="text-[11px] text-rose-600 block font-medium">
                    Informe um número maior que zero.
                  </span>
                ) : (
                  <span className="text-[11px] text-emerald-600 block font-medium">
                    Quantidade válida.
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Unidade de Medida <span className="text-rose-500">*</span>
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as UnitType)}
                  required
                  className="w-full px-3.5 py-3 text-sm sm:text-base bg-white border border-slate-300 rounded-xl focus:border-[#17365D] outline-none font-semibold text-slate-800 transition-all min-h-[48px]"
                >
                  {UNITS.map(u => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Fator de Conversão
                </label>
                <div className="flex items-center justify-between px-3.5 py-3 bg-white border border-sky-200 rounded-xl text-slate-800 min-h-[48px]">
                  <span className="text-xs text-slate-500 font-medium">Multiplicador:</span>
                  <span className="text-sm font-bold font-mono text-[#17365D] tabular-nums">
                    × {conversion.factor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Quantidade Convertida (Total)
                </label>
                <div className="flex items-center justify-between px-3.5 py-3 bg-[#17365D] text-white rounded-xl shadow-sm min-h-[48px]">
                  <span className="text-xs text-sky-200 font-medium">Convertido:</span>
                  <span className="text-base font-bold font-mono tabular-nums text-emerald-300">
                    {conversion.convertedQuantity}
                  </span>
                </div>
              </div>

            </div>

          </div>

          {/* Seção 4: Setor & Responsável */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Setor de Destino <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value as SectorType)}
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800 transition-all"
                >
                  {SECTORS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Responsável pelo Recebimento <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Nome do conferente / operador"
                  value={responsiblePerson}
                  onChange={(e) => setResponsiblePerson(e.target.value)}
                  required
                  className={`w-full pl-9 pr-8 py-2.5 text-sm bg-slate-50 border rounded-lg outline-none transition-all ${
                    responsiblePerson.trim() 
                      ? 'border-emerald-500 bg-emerald-50/20 text-slate-900' 
                      : 'border-slate-300 focus:bg-white focus:border-[#17365D]'
                  }`}
                />
                {responsiblePerson.trim() && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-3 pointer-events-none" />
                )}
              </div>
            </div>

          </div>

          {/* Seção 5: Conferência */}
          <div className="border-t border-slate-200 pt-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-[#17365D]" />
              <span>Conferência</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">1. Quantidade</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['Conforme', 'Com divergência', 'Pendente'] as QuantityCheck[]).map(status => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => setQuantityCheck(status)}
                      className={`px-2 py-1.5 text-[11px] font-semibold rounded-md transition-all text-center cursor-pointer ${
                        quantityCheck === status
                          ? status === 'Conforme'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : status === 'Com divergência'
                            ? 'bg-rose-600 text-white shadow-sm'
                            : 'bg-amber-500 text-white shadow-sm'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">2. Condição das Embalagens</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Conforme', 'Não conforme'] as PackageCondition[]).map(status => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => setPackageCondition(status)}
                      className={`px-2 py-1.5 text-[11px] font-semibold rounded-md transition-all text-center cursor-pointer ${
                        packageCondition === status
                          ? status === 'Conforme'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-rose-600 text-white shadow-sm'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">3. Documentação Fiscal</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['Conforme', 'Com divergência', 'Pendente'] as DocCheck[]).map(status => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => setDocCheck(status)}
                      className={`px-2 py-1.5 text-[11px] font-semibold rounded-md transition-all text-center cursor-pointer ${
                        docCheck === status
                          ? status === 'Conforme'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : status === 'Com divergência'
                            ? 'bg-rose-600 text-white shadow-sm'
                            : 'bg-amber-500 text-white shadow-sm'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>

          {/* Seção 6: Observações */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Observações
            </label>
            <textarea
              rows={2}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Descreva particularidades, lotes de cilindros ou motivo de divergências..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none transition-all"
            />
          </div>

          {/* Seção 7: Evidência Fotográfica do Pátio */}
          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                Fotografia dos Cilindros / Pátio
              </label>
              {photoDataUrl && (
                <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 normal-case">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Foto salva com carimbo
                </span>
              )}
            </div>

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleGalleryPhotoSelect}
              className="hidden"
            />

            {isProcessingGallery && (
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl mb-3 flex items-center justify-center gap-2 text-xs font-semibold text-sky-800">
                <div className="w-4 h-4 border-2 border-sky-600 border-t-transparent rounded-full animate-spin" />
                <span>Aplicando carimbo operacional EGSA na imagem...</span>
              </div>
            )}

            {photoDataUrl ? (
              <div className="relative rounded-2xl border border-slate-300 overflow-hidden bg-slate-900 max-w-md mx-auto shadow-md">
                <img
                  src={photoDataUrl}
                  alt="Foto do recebimento"
                  className="w-full h-52 object-cover"
                />
                
                {/* Barra de Ações Permanente para Celular (Sem Depender de Hover) */}
                <div className="p-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCameraModalOpen(true)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold active:scale-95 transition-all cursor-pointer min-h-[42px]"
                  >
                    <Camera className="w-3.5 h-3.5 text-sky-300" />
                    <span>Nova Foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold active:scale-95 transition-all cursor-pointer min-h-[42px]"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Galeria</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl('')}
                    className="flex items-center justify-center p-2.5 bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white rounded-xl active:scale-95 transition-all cursor-pointer min-h-[42px] min-w-[42px]"
                    title="Remover foto"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsCameraModalOpen(true)}
                  className="p-4 border-2 border-dashed border-sky-300 hover:border-[#17365D] rounded-2xl bg-sky-50/60 hover:bg-sky-50 transition-all flex items-center justify-center sm:justify-start gap-3 text-left group cursor-pointer min-h-[58px] active:scale-[0.99]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#17365D] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Camera className="w-5 h-5 text-sky-200" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[#17365D] block">
                      Tirar Foto (Câmera)
                    </span>
                    <span className="text-[11px] text-slate-500 block leading-tight">
                      Disparo instantâneo com carimbo
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="p-4 border-2 border-dashed border-slate-300 hover:border-slate-400 rounded-2xl bg-slate-50 hover:bg-slate-100/60 transition-all flex items-center justify-center sm:justify-start gap-3 text-left group cursor-pointer min-h-[58px] active:scale-[0.99]"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 shadow-2xs">
                    <ImageIcon className="w-5 h-5 text-slate-600" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Escolher da Galeria
                    </span>
                    <span className="text-[11px] text-slate-500 block leading-tight">
                      Selecionar foto salva no celular
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Botão de Envio Principal */}
          <div className="border-t border-slate-200 pt-5 flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={saveState === 'saving' || !isQuantityValid}
              className="px-8 py-4 bg-[#17365D] hover:bg-[#0D213A] active:scale-[0.99] text-white font-extrabold text-base rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer w-full sm:w-auto min-h-[54px]"
            >
              {saveState === 'saving' ? (
                <>
                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                  <span>Salvando no Firestore...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 text-sky-300" />
                  <span>Salvar Recebimento</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>

      {/* Modal da Câmera */}
      <CameraCaptureModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onCapture={(watermarked) => setPhotoDataUrl(watermarked)}
        invoiceNumber={invoiceNumber}
        gasName={selectedGas?.name}
        responsiblePerson={responsiblePerson}
      />

      {/* Modal de Animação ao Salvar Recebimento */}
      <SaveSuccessAnimationModal
        isOpen={isSuccessAnimOpen}
        saveState={saveState}
        savedSummary={savedReceiptSummary}
        onClose={() => setIsSuccessAnimOpen(false)}
        onNewReceipt={() => {
          setIsSuccessAnimOpen(false);
          setSaveState('idle');
        }}
        onGoToDashboard={() => {
          setIsSuccessAnimOpen(false);
          if (isMasterAuthenticated) {
            setActiveTab('dashboard');
          } else {
            openMasterLoginModal('dashboard');
          }
        }}
      />

    </div>
  );
};
