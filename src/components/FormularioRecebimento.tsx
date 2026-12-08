import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import {
  calculateCompanyConversion,
  calculateOverallStatus,
  getConvertedUnitLabel,
  summarizeReceiptItems
} from '../data/companies';
import {
  CompanyId,
  UnitType,
  SectorType,
  QuantityCheck,
  PackageCondition,
  DocCheck,
  GasReceiptItem
} from '../types';
import { CameraCaptureModal } from './CameraCaptureModal';
import { SaveSuccessAnimationModal } from './SaveSuccessAnimationModal';
import { applyWatermark } from '../utils/watermark';
import { extractPublicInvoiceOcrApi } from '../data/apiClient';
import {
  Camera,
  Trash2,
  CheckCircle2,
  AlertCircle,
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
  X,
  Calendar,
  Clock,
  Plus,
  Minus,
  CheckCircle,
  Loader2,
  ChevronDown,
  Layers
} from 'lucide-react';

interface DraftGasItem {
  uid: string;
  gasId: string;
  quantity: number | '';
  unit: UnitType;
}

const makeUid = () => `gas-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const getLocalDateString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const getLocalTimeString = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function validateDateAndTime(dateStr: string, timeStr: string): { isValid: boolean; error: string | null } {
  if (!dateStr || !timeStr) {
    return { isValid: false, error: 'Preencha a data e o horário do recebimento.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { isValid: false, error: 'Formato de data inválido.' };
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const isRealCalendarDate =
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d &&
    y >= 2020 &&
    y <= 2100;

  if (!isRealCalendarDate) {
    return { isValid: false, error: 'Informe uma data válida entre 2020 e 2100.' };
  }

  if (!/^\d{2}:\d{2}$/.test(timeStr)) {
    return { isValid: false, error: 'Formato de horário inválido.' };
  }
  const [hh, mm] = timeStr.split(':').map(Number);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return { isValid: false, error: 'Horário fora do intervalo válido (00:00 a 23:59).' };
  }

  return { isValid: true, error: null };
}

export const FormularioRecebimento: React.FC = () => {
  const {
    addReceipt,
    goToAdminSection,
    setPhotoModalData,
    companies,
    selectedCompany,
    selectCompany,
    showToast,
    isMasterAuthenticated
  } = useGasReceipts();

  const getDraftKey = (companyId: string) => `egsa_receipt_form_draft_v5_${companyId}`;
  const getLegacyDraftKey = (companyId: string) => `egsa_receipt_form_draft_v4_${companyId}`;

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const invoiceFileInputRef = useRef<HTMLInputElement>(null);
  const loadedCompanyRef = useRef<string | null>(null);
  const pendingClientRequestIdRef = useRef<string | null>(null);

  // Data padrão (sempre o dia atual) e horário inicial automático
  const [date, setDate] = useState<string>(() => getLocalDateString());
  const [time, setTime] = useState<string>(() => getLocalTimeString());
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');

  // Múltiplos gases no mesmo recebimento
  const [items, setItems] = useState<DraftGasItem[]>([
    { uid: 'item-initial', gasId: '', quantity: 1, unit: selectedCompany.defaultUnit }
  ]);

  // Anexo de Nota Fiscal (PDF ou Imagem)
  const [invoiceAttachmentUrl, setInvoiceAttachmentUrl] = useState<string>('');
  const [invoiceAttachmentName, setInvoiceAttachmentName] = useState<string>('');
  const [invoiceAttachmentType, setInvoiceAttachmentType] = useState<'pdf' | 'image'>('pdf');
  const [isOcrProcessing, setIsOcrProcessing] = useState<boolean>(false);
  const [ocrMessage, setOcrMessage] = useState<string | null>(null);

  const [sector, setSector] = useState<SectorType>(selectedCompany.defaultSector);
  const [responsiblePerson, setResponsiblePerson] = useState<string>('');

  // Conferência estritamente binária (Conforme / Não conforme)
  const [quantityCheck, setQuantityCheck] = useState<QuantityCheck>('Conforme');
  const [packageCondition, setPackageCondition] = useState<PackageCondition>('Conforme');
  const [docCheck, setDocCheck] = useState<DocCheck>('Conforme');

  const [observations, setObservations] = useState<string>('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [isProcessingGallery, setIsProcessingGallery] = useState<boolean>(false);

  // Modais e estados de gravação
  const [isCameraModalOpen, setIsCameraModalOpen] = useState<boolean>(false);
  const [isSuccessAnimOpen, setIsSuccessAnimOpen] = useState<boolean>(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);
  const [savedReceiptSummary, setSavedReceiptSummary] = useState<string | null>(null);

  const dateTimeValidation = useMemo(() => validateDateAndTime(date, time), [date, time]);

  // Catálogo ativo da unidade selecionada
  const activeGasCatalog = useMemo(
    () => selectedCompany.gasCatalog.filter(g => g.active !== false),
    [selectedCompany.gasCatalog]
  );

  const selectedCompanyRef = useRef(selectedCompany);
  selectedCompanyRef.current = selectedCompany;

  // Restaurar rascunho isolado apenas quando o usuário troca de unidade de negócio
  useEffect(() => {
    const currentCompany = selectedCompanyRef.current;
    loadedCompanyRef.current = null;
    pendingClientRequestIdRef.current = null;
    const companyDraftKey = getDraftKey(currentCompany.id);
    let restored = false;

    try {
      const savedV5 = localStorage.getItem(companyDraftKey);
      const savedLegacy =
        localStorage.getItem(getLegacyDraftKey(currentCompany.id)) ||
        (currentCompany.id === 'EGSA' ? localStorage.getItem('egsa_receipt_form_draft_v3') : null);
      const raw = savedV5 || savedLegacy;

      if (raw) {
        const d = JSON.parse(raw);
        // A data padrão em todos os perfis de empresas deve ser SEMPRE o dia atual
        setDate(getLocalDateString());
        setTime(getLocalTimeString());

        if (Array.isArray(d.items) && d.items.length > 0) {
          const validItems: DraftGasItem[] = d.items.map((it: Partial<DraftGasItem>) => {
            const gasExists = currentCompany.gasCatalog.some(
              g => g.id === it.gasId && g.active !== false
            );
            return {
              uid: it.uid || makeUid(),
              gasId: gasExists && it.gasId ? it.gasId : '',
              quantity: it.quantity !== undefined && it.quantity !== '' ? Number(it.quantity) : 1,
              unit:
                it.unit && currentCompany.units.includes(it.unit)
                  ? it.unit
                  : currentCompany.defaultUnit
            };
          });
          setItems(validItems);
        } else {
          const gasExists = currentCompany.gasCatalog.some(
            g => g.id === d.selectedGasId && g.active !== false
          );
          setItems([
            {
              uid: 'item-initial',
              gasId: gasExists ? d.selectedGasId : '',
              quantity: d.quantity !== undefined && d.quantity !== '' ? Number(d.quantity) : 1,
              unit:
                d.unit && currentCompany.units.includes(d.unit)
                  ? d.unit
                  : currentCompany.defaultUnit
            }
          ]);
        }

        setInvoiceNumber(d.invoiceNumber !== undefined ? d.invoiceNumber : '');
        setInvoiceAttachmentUrl(d.invoiceAttachmentUrl || '');
        setInvoiceAttachmentName(d.invoiceAttachmentName || '');
        setInvoiceAttachmentType(d.invoiceAttachmentType || 'pdf');
        setSector(
          d.sector && currentCompany.sectors.includes(d.sector)
            ? d.sector
            : currentCompany.defaultSector
        );
        setResponsiblePerson(d.responsiblePerson !== undefined ? d.responsiblePerson : '');
        setQuantityCheck(d.quantityCheck === 'Não conforme' ? 'Não conforme' : 'Conforme');
        setPackageCondition(d.packageCondition === 'Não conforme' ? 'Não conforme' : 'Conforme');
        setDocCheck(d.docCheck === 'Não conforme' ? 'Não conforme' : 'Conforme');
        setObservations(d.observations !== undefined ? d.observations : '');
        setPhotoDataUrl(d.photoDataUrl || '');
        restored = true;
      }
    } catch {
      // Ignorar
    }

    if (!restored) {
      setDate(getLocalDateString());
      setTime(getLocalTimeString());
      setItems([{ uid: makeUid(), gasId: '', quantity: 1, unit: currentCompany.defaultUnit }]);
      setInvoiceNumber('');
      setInvoiceAttachmentUrl('');
      setInvoiceAttachmentName('');
      setInvoiceAttachmentType('pdf');
      setSector(currentCompany.defaultSector);
      setResponsiblePerson('');
      setQuantityCheck('Conforme');
      setPackageCondition('Conforme');
      setDocCheck('Conforme');
      setObservations('');
      setPhotoDataUrl('');
    }

    setSaveState('idle');
    setSaveErrorMessage(null);
    loadedCompanyRef.current = currentCompany.id;
  }, [selectedCompany.id]);

  // Salvar rascunho isolado por empresa
  useEffect(() => {
    if (loadedCompanyRef.current !== selectedCompany.id) return;
    if (saveState === 'success' || saveState === 'saving') return;
    try {
      const draft = {
        date,
        items,
        invoiceNumber,
        invoiceAttachmentUrl,
        invoiceAttachmentName,
        invoiceAttachmentType,
        sector,
        responsiblePerson,
        quantityCheck,
        packageCondition,
        docCheck,
        observations,
        photoDataUrl
      };
      localStorage.setItem(getDraftKey(selectedCompany.id), JSON.stringify(draft));
    } catch {
      // Ignorar
    }
  }, [
    selectedCompany.id,
    date,
    items,
    invoiceNumber,
    invoiceAttachmentUrl,
    invoiceAttachmentName,
    invoiceAttachmentType,
    sector,
    responsiblePerson,
    quantityCheck,
    packageCondition,
    docCheck,
    observations,
    photoDataUrl,
    saveState
  ]);

  // Conversões calculadas para cada item
  const resolvedItems = useMemo(() => {
    return items.map(item => {
      const gas = selectedCompany.gasCatalog.find(g => g.id === item.gasId) || null;
      const qtyNum = Number(item.quantity) || 0;
      const conv = calculateCompanyConversion(
        gas?.fullName || '',
        item.unit,
        qtyNum,
        selectedCompany
      );
      const isQtyValid = item.quantity !== '' && qtyNum > 0;
      return {
        ...item,
        gas,
        qtyNum,
        factor: conv.factor,
        convertedQuantity: conv.convertedQuantity,
        convertedUnitLabel: getConvertedUnitLabel(item.unit, conv.factor),
        isQtyValid
      };
    });
  }, [items, selectedCompany]);

  const areAllItemsValid = useMemo(
    () =>
      resolvedItems.length > 0 &&
      resolvedItems.every(it => Boolean(it.gas) && it.isQtyValid),
    [resolvedItems]
  );

  const lastResolvedItem = resolvedItems[resolvedItems.length - 1];
  const canAddAnotherGas = Boolean(lastResolvedItem?.gas && lastResolvedItem?.isQtyValid);

  const totalConvertedSum = useMemo(
    () =>
      Math.round(
        resolvedItems.reduce((acc, it) => acc + it.convertedQuantity, 0) * 100
      ) / 100,
    [resolvedItems]
  );

  const isInvoiceValid =
    invoiceNumber.trim() === '' || /^[\w\d\s./-]{2,20}$/i.test(invoiceNumber.trim());

  const overallStatus = calculateOverallStatus(quantityCheck, packageCondition, docCheck);

  // Handlers dos itens de gás
  const handleAddGasItem = () => {
    setItems(prev => [
      ...prev,
      { uid: makeUid(), gasId: '', quantity: 1, unit: selectedCompany.defaultUnit }
    ]);
  };

  const handleRemoveGasItem = (uid: string) => {
    setItems(prev => (prev.length <= 1 ? prev : prev.filter(it => it.uid !== uid)));
  };

  const handleItemGasChange = (uid: string, gasId: string) => {
    const found = selectedCompany.gasCatalog.find(g => g.id === gasId) || null;
    setItems(prev =>
      prev.map(it => {
        if (it.uid !== uid) return it;
        return {
          ...it,
          gasId,
          unit: found ? found.defaultUnit : it.unit
        };
      })
    );
  };

  const handleItemQuantityChange = (uid: string, val: number | '') => {
    setItems(prev => prev.map(it => (it.uid === uid ? { ...it, quantity: val } : it)));
  };

  const handleItemStepQuantity = (uid: string, delta: number) => {
    setItems(prev =>
      prev.map(it => {
        if (it.uid !== uid) return it;
        const current = Number(it.quantity) || 0;
        const next = Math.max(1, current + delta);
        return { ...it, quantity: next };
      })
    );
  };

  const handleItemUnitChange = (uid: string, unit: UnitType) => {
    setItems(prev => prev.map(it => (it.uid === uid ? { ...it, unit } : it)));
  };

  // Executar OCR no documento de NF (via rota protegida)
  const processOcrForInvoice = async (fileDataUrl: string, fileName: string) => {
    setIsOcrProcessing(true);
    setOcrMessage('Lendo Nota Fiscal...');

    try {
      const data = await extractPublicInvoiceOcrApi(fileDataUrl, fileName);
      if (data.invoiceNumber && data.invoiceNumber.trim()) {
        const detected = data.invoiceNumber.trim();
        if (!invoiceNumber.trim()) {
          setInvoiceNumber(detected);
          setOcrMessage(`Número da NF identificado: ${detected}`);
        } else {
          setOcrMessage(`Leitura identificou NF: ${detected} (campo mantido como "${invoiceNumber}")`);
        }
        return;
      }

      const nameMatch = fileName.match(/\d{4,9}/);
      if (nameMatch && !invoiceNumber.trim()) {
        setInvoiceNumber(nameMatch[0]);
        setOcrMessage(`Número extraído do nome do arquivo: ${nameMatch[0]}`);
      } else {
        setOcrMessage('Documento anexado. Verifique e informe o número da NF se necessário.');
      }
    } catch {
      const nameMatch = fileName.match(/\d{4,9}/);
      if (nameMatch && !invoiceNumber.trim()) {
        setInvoiceNumber(nameMatch[0]);
        setOcrMessage(`Número extraído do nome do arquivo: ${nameMatch[0]}`);
      } else {
        setOcrMessage('Documento anexado com sucesso.');
      }
    } finally {
      setIsOcrProcessing(false);
      setTimeout(() => setOcrMessage(null), 6000);
    }
  };

  // Foto da galeria do pátio
  const handleGalleryPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      showToast('A imagem deve ter no máximo 8MB.', 'error');
      if (e.target) e.target.value = '';
      return;
    }

    const firstGasName =
      resolvedItems.length > 1
        ? `${resolvedItems.filter(i => i.gas).length} gases (${resolvedItems[0]?.gas?.name || ''})`
        : resolvedItems[0]?.gas?.name;

    try {
      setIsProcessingGallery(true);
      const safeDate = dateTimeValidation.isValid ? date : getLocalDateString();
      const safeTime = dateTimeValidation.isValid ? time : getLocalTimeString();
      const watermarked = await applyWatermark(file, {
        companyName: selectedCompany.displayName,
        invoiceNumber: invoiceNumber.trim() || undefined,
        gasName: firstGasName,
        responsiblePerson: responsiblePerson.trim() || undefined,
        customDateTime: `${safeDate}T${safeTime}:00`
      });
      setPhotoDataUrl(watermarked);
    } catch (err) {
      console.error('Erro ao carregar imagem:', err);
      showToast('Não foi possível processar a imagem selecionada.', 'error');
    } finally {
      setIsProcessingGallery(false);
      if (e.target) e.target.value = '';
    }
  };

  // Anexo da NF
  const handleInvoiceFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('O arquivo da NF deve ter no máximo 5MB.', 'error');
      if (e.target) e.target.value = '';
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const type: 'pdf' | 'image' = isPdf ? 'pdf' : 'image';

    const reader = new FileReader();
    reader.onload = event => {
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

  // Resetar campos após salvar
  const resetFormFields = () => {
    setDate(getLocalDateString());
    setTime(getLocalTimeString());
    setItems([{ uid: makeUid(), gasId: '', quantity: 1, unit: selectedCompany.defaultUnit }]);
    setInvoiceNumber('');
    setInvoiceAttachmentUrl('');
    setInvoiceAttachmentName('');
    setObservations('');
    setPhotoDataUrl('');
    setQuantityCheck('Conforme');
    setPackageCondition('Conforme');
    setDocCheck('Conforme');
    pendingClientRequestIdRef.current = null;
    try {
      localStorage.removeItem(getDraftKey(selectedCompany.id));
      localStorage.removeItem(getLegacyDraftKey(selectedCompany.id));
      if (selectedCompany.id === 'EGSA') {
        localStorage.removeItem('egsa_receipt_form_draft_v3');
      }
    } catch {
      // Ignorar
    }
  };

  // Submissão com confirmação efetiva do banco antes de exibir sucesso
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveErrorMessage(null);

    if (!dateTimeValidation.isValid) {
      setSaveErrorMessage(dateTimeValidation.error || 'Data ou horário inválidos.');
      return;
    }

    if (resolvedItems.some(it => !it.gas)) {
      setSaveErrorMessage('Selecione o tipo de gás para todos os itens adicionados.');
      return;
    }

    if (resolvedItems.some(it => !it.isQtyValid)) {
      setSaveErrorMessage('Informe uma quantidade válida e maior que zero em todos os itens.');
      return;
    }

    if (!responsiblePerson.trim()) {
      setSaveErrorMessage('Informe o nome do responsável pelo recebimento.');
      return;
    }

    if (!pendingClientRequestIdRef.current) {
      pendingClientRequestIdRef.current = `req-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }

    try {
      setSaveState('saving');
      setIsSuccessAnimOpen(false);

      const dateTime = `${date}T${time}:00`;
      const finalInvoice = invoiceNumber.trim() || 'Sem NF';

      const builtItems: GasReceiptItem[] = resolvedItems.map((it, idx) => ({
        id: it.uid || `item-${idx}`,
        gasCode: it.gas!.code,
        gasName: it.gas!.name,
        gasFullName: it.gas!.fullName,
        supplier: it.gas!.supplier,
        quantity: it.qtyNum,
        unit: it.unit,
        conversionFactor: it.factor,
        convertedQuantity: it.convertedQuantity
      }));

      const summaryObj = summarizeReceiptItems(builtItems);
      const summaryText =
        builtItems.length > 1
          ? `${builtItems.length} gases · Total: ${summaryObj.convertedQuantity} · NF: ${finalInvoice}`
          : `${builtItems[0].gasName} - ${builtItems[0].quantity} ${builtItems[0].unit} (NF: ${finalInvoice})`;

      await addReceipt({
        clientRequestId: pendingClientRequestIdRef.current,
        companyId: selectedCompany.id,
        dateTime,
        date,
        time,
        gasCode: summaryObj.gasCode,
        gasName: summaryObj.gasName,
        gasFullName: summaryObj.gasFullName,
        supplier: summaryObj.supplier,
        invoiceNumber: finalInvoice,
        quantity: summaryObj.quantity,
        unit: summaryObj.unit,
        conversionFactor: summaryObj.conversionFactor,
        convertedQuantity: summaryObj.convertedQuantity,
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

      pendingClientRequestIdRef.current = null;
      setSavedReceiptSummary(summaryText);
      setSaveState('success');
      setIsSuccessAnimOpen(true);
      resetFormFields();

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      console.error('Erro ao salvar no banco de dados:', err);
      setIsSuccessAnimOpen(false);
      setSaveState('error');
      setSaveErrorMessage(
        err instanceof Error
          ? err.message
          : 'Ocorreu uma falha ao confirmar o salvamento no banco de dados. Tente novamente.'
      );
    }
  };

  // Agrupamento de fornecedores incluindo eventuais fornecedores adicionados na Central de Controle
  const supplierGroups = useMemo(() => {
    const groups = new Map<string, typeof activeGasCatalog>();
    selectedCompany.suppliers.forEach(s => groups.set(s, []));
    activeGasCatalog.forEach(g => {
      const list = groups.get(g.supplier) || [];
      list.push(g);
      groups.set(g.supplier, list);
    });
    return Array.from(groups.entries()).filter(([, list]) => list.length > 0);
  }, [selectedCompany.suppliers, activeGasCatalog]);

  const watermarkGasSummary =
    resolvedItems.length > 1
      ? `${resolvedItems.filter(i => i.gas).length} gases (${resolvedItems[0]?.gas?.name || ''})`
      : resolvedItems[0]?.gas?.name;

  return (
    <div className="max-w-2xl mx-auto py-2 sm:py-4 px-2.5 sm:px-4">
      {/* Banner de Sucesso */}
      {saveState === 'success' && (
        <div className="mb-3.5 p-4 bg-gradient-to-r from-emerald-900 to-[#17365D] text-white rounded-2xl shadow-xl border border-emerald-500/40 animate-scale-up space-y-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-lg">
              <CheckCircle className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Recebimento salvo!
              </h3>
              {savedReceiptSummary && (
                <span className="text-xs text-sky-200 font-mono block break-words">
                  {savedReceiptSummary}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2.5 border-t border-white/15">
            <button
              type="button"
              onClick={() => setSaveState('idle')}
              className="min-h-[40px] px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Novo recebimento</span>
            </button>

            {isMasterAuthenticated && (
              <button
                type="button"
                onClick={() => goToAdminSection('dashboard')}
                className="min-h-[40px] px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl border border-white/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Painel Administrativo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Alerta de Erro */}
      {(saveState === 'error' || saveErrorMessage) && saveState !== 'success' && (
        <div className="mb-3.5 p-3 bg-rose-50 border border-rose-300 rounded-xl text-rose-900 flex items-center justify-between gap-3 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="text-xs font-semibold">
              {saveErrorMessage || 'Não foi possível salvar o registro. Tente novamente.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSaveErrorMessage(null)}
            className="text-xs font-bold text-rose-700 hover:underline cursor-pointer px-2 py-1"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Card Principal Compacto */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
        {/* Overlay de Carregamento */}
        {saveState === 'saving' && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm z-30 flex flex-col items-center justify-center text-white space-y-3 animate-fade-in p-4">
            <div className="w-12 h-12 rounded-2xl bg-[#17365D] border border-sky-400/40 flex items-center justify-center shadow-2xl">
              <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
            </div>
            <div className="text-center">
              <h3 className="text-sm font-bold text-white">Gravando no banco de dados...</h3>
            </div>
          </div>
        )}

        {/* Cabeçalho Compacto do Formulário */}
        <div className="bg-[#17365D] text-white px-3.5 py-2 sm:px-4 sm:py-2.5 border-b border-[#0D213A] flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold tracking-tight text-white truncate">
            Recebimento de Gases
          </h2>

          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
              overallStatus === 'conforme'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
            }`}
          >
            {overallStatus === 'conforme' ? 'Conforme' : 'Não conforme'}
          </span>
        </div>

        {/* Corpo do Formulário */}
        <form onSubmit={handleSubmit} className="p-3 sm:p-4 space-y-2.5 sm:space-y-3">
          {/* Seção 1: Unidade de Negócio, Data & Horário (#formulario-data-horario) e Nota Fiscal */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
              {/* Dropdown UNIDADE DE NEGÓCIO */}
              <div className="sm:col-span-4 space-y-1 min-w-0">
                <label
                  htmlFor="select-unidade-negocio"
                  className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1 cursor-pointer select-none min-h-[22px]"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#17365D] shrink-0" />
                  <span className="truncate">UNIDADE DE NEGÓCIO</span>
                </label>

                <div className="relative">
                  <select
                    id="select-unidade-negocio"
                    value={selectedCompany.id}
                    onChange={e => {
                      const nextId = e.target.value as CompanyId;
                      if (nextId !== selectedCompany.id) {
                        selectCompany(nextId);
                        const comp = companies.find(c => c.id === nextId);
                        showToast(
                          `Unidade alterada para ${comp?.displayName || nextId}.`,
                          'info'
                        );
                      }
                    }}
                    className="w-full h-11 sm:h-10 pl-3 pr-8 text-base sm:text-sm font-bold text-[#17365D] bg-slate-50/80 hover:bg-white focus:bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/25 outline-none transition-all duration-200 cursor-pointer appearance-none truncate"
                  >
                    {companies.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.displayName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Componente Data e Horário (#formulario-data-horario) */}
              <div className="sm:col-span-5 space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-h-[22px]">
                  <label
                    htmlFor="input-data-recebimento"
                    className="text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer select-none"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#17365D] shrink-0" />
                    <span>Data e Horário</span>
                    <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setDate(getLocalDateString());
                      setTime(getLocalTimeString());
                    }}
                    className="text-[11px] font-bold text-[#17365D] hover:text-[#0D213A] cursor-pointer bg-sky-50 hover:bg-sky-100 border border-sky-200/80 px-2 py-0.5 rounded-md transition-all duration-150 active:scale-95 touch-manipulation shrink-0"
                  >
                    Agora
                  </button>
                </div>

                <div
                  id="formulario-data-horario"
                  className={`group flex flex-wrap min-[380px]:flex-nowrap items-center gap-1.5 px-2.5 py-0.5 min-h-[44px] sm:min-h-[40px] rounded-xl border transition-all duration-200 ease-out focus-within:ring-2 ${
                    dateTimeValidation.isValid
                      ? 'border-emerald-500/80 bg-emerald-50/15 hover:border-emerald-600 hover:bg-white focus-within:bg-white focus-within:border-[#0284C7] focus-within:ring-[#0284C7]/25'
                      : 'border-rose-500 bg-rose-50/40 hover:border-rose-600 focus-within:bg-white focus-within:border-rose-600 focus-within:ring-rose-500/20'
                  }`}
                >
                  <input
                    id="input-data-recebimento"
                    type="date"
                    aria-label="Data do recebimento"
                    aria-invalid={!dateTimeValidation.isValid}
                    aria-describedby={!dateTimeValidation.isValid ? 'formulario-data-horario-feedback' : undefined}
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    required
                    style={{ colorScheme: 'light' }}
                    className="min-w-[130px] flex-[1.35] h-9 bg-transparent text-base sm:text-sm font-mono font-semibold text-slate-900 outline-none cursor-pointer touch-manipulation appearance-none"
                  />

                  <span
                    className="hidden min-[380px]:block h-5 w-px bg-slate-300/90 shrink-0"
                    aria-hidden="true"
                  />

                  <div className="flex items-center gap-1 min-w-[96px] flex-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" aria-hidden="true" />
                    <input
                      id="input-horario-recebimento"
                      type="time"
                      aria-label="Horário do recebimento"
                      aria-invalid={!dateTimeValidation.isValid}
                      aria-describedby={!dateTimeValidation.isValid ? 'formulario-data-horario-feedback' : undefined}
                      value={time}
                      onChange={e => setTime(e.target.value)}
                      required
                      style={{ colorScheme: 'light' }}
                      className="min-w-0 w-full h-9 bg-transparent text-base sm:text-sm font-mono font-semibold text-slate-900 outline-none cursor-pointer touch-manipulation appearance-none"
                    />
                  </div>

                  <span
                    className="shrink-0 flex items-center justify-center pl-0.5 ml-auto min-[380px]:ml-0"
                    title={dateTimeValidation.isValid ? 'Data e horário válidos' : (dateTimeValidation.error || 'Data ou horário inválidos')}
                  >
                    {dateTimeValidation.isValid ? (
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-600 transition-transform duration-200 scale-100"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        className="w-4 h-4 text-rose-600 transition-transform duration-200 scale-100"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </div>

                {!dateTimeValidation.isValid && dateTimeValidation.error && (
                  <p
                    id="formulario-data-horario-feedback"
                    role="alert"
                    className="text-[11px] font-medium text-rose-600 leading-tight"
                  >
                    {dateTimeValidation.error}
                  </p>
                )}
              </div>

              {/* Nota Fiscal + OCR */}
              <div className="sm:col-span-3 space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-h-[22px]">
                  <label
                    htmlFor="input-numero-nf"
                    className="text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer select-none truncate"
                  >
                    <ReceiptText className="w-3.5 h-3.5 text-[#17365D] shrink-0" />
                    <span className="truncate">Nota Fiscal</span>
                  </label>

                  {!invoiceAttachmentUrl && (
                    <button
                      type="button"
                      onClick={() => invoiceFileInputRef.current?.click()}
                      className="text-[11px] font-bold text-[#17365D] hover:text-[#0D213A] flex items-center gap-1 cursor-pointer bg-sky-50 hover:bg-sky-100 border border-sky-200/80 px-2 py-0.5 rounded-md transition-all active:scale-95 touch-manipulation shrink-0"
                      title="Anexar NF (PDF ou foto)"
                    >
                      <Paperclip className="w-3 h-3 text-sky-700" />
                      <span>OCR</span>
                    </button>
                  )}
                </div>

                <div className="relative w-full min-w-0">
                  <ReceiptText className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    id="input-numero-nf"
                    type="text"
                    enterKeyHint="next"
                    placeholder="NF (opcional)"
                    value={invoiceNumber}
                    onChange={e => setInvoiceNumber(e.target.value)}
                    className={`w-full h-10 min-h-[40px] pl-8 pr-8 text-base sm:text-sm font-mono font-semibold bg-slate-50/80 hover:bg-white focus:bg-white border rounded-xl outline-none transition-all box-border ${
                      !isInvoiceValid
                        ? 'border-rose-400 bg-rose-50/30 text-rose-900 focus:border-rose-600'
                        : invoiceNumber.trim()
                        ? 'border-emerald-500 bg-emerald-50/20 text-slate-900 focus:border-emerald-600'
                        : 'border-slate-300 focus:border-[#17365D] focus:ring-2 focus:ring-sky-500/20'
                    }`}
                  />
                  {invoiceNumber.trim() && isInvoiceValid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>
              </div>
            </div>

            {invoiceNumber.trim() && !isInvoiceValid && (
              <span className="text-[11px] text-rose-600 block font-medium">
                Formato de NF com caracteres incomuns.
              </span>
            )}

            <input
              ref={invoiceFileInputRef}
              type="file"
              accept="application/pdf,image/*"
              onChange={handleInvoiceFileSelect}
              className="hidden"
            />

            {isOcrProcessing && (
              <div className="p-2 bg-sky-50 border border-sky-200 rounded-xl flex items-center gap-2 text-xs text-sky-800">
                <Sparkles className="w-3.5 h-3.5 text-sky-600 animate-spin" />
                <span>Lendo Nota Fiscal via OCR...</span>
              </div>
            )}

            {ocrMessage && !isOcrProcessing && (
              <div className="p-2 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-900 flex items-center justify-between gap-2">
                <span>{ocrMessage}</span>
                <button
                  type="button"
                  onClick={() => setOcrMessage(null)}
                  className="text-sky-600 hover:text-sky-900 p-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {invoiceAttachmentUrl && (
              <div className="p-2 bg-sky-50/70 border border-sky-200 rounded-xl flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  {invoiceAttachmentType === 'pdf' ? (
                    <div className="p-1.5 bg-rose-100 text-rose-700 rounded-lg shrink-0">
                      <FileText className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <div className="p-1.5 bg-sky-100 text-sky-700 rounded-lg shrink-0">
                      <ImageIcon className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800 truncate block text-xs">
                      {invoiceAttachmentName || 'Nota_Fiscal'}
                    </span>
                    <span className="text-[10px] text-slate-500 block uppercase">
                      {invoiceAttachmentType === 'pdf' ? 'PDF' : 'Imagem'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoModalData({
                        url: invoiceAttachmentUrl,
                        title: `Nota Fiscal ${invoiceNumber ? `(${invoiceNumber})` : ''}`,
                        subtitle: invoiceAttachmentName || 'Documento Anexado',
                        isPdf: invoiceAttachmentType === 'pdf',
                        fileName: invoiceAttachmentName
                      })
                    }
                    className="min-h-[32px] px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-sky-700" />
                    <span>Ver</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveInvoiceAttachment}
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                    title="Remover anexo da NF"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Seção 2: Itens de Gás, Quantidades e Conversão */}
          <div className="p-2.5 sm:p-3 bg-sky-50/40 rounded-xl border border-sky-200/80 space-y-2">
            <div className="flex items-center justify-between gap-2 border-b border-sky-200/70 pb-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Layers className="w-3.5 h-3.5 text-[#17365D] shrink-0" />
                <h3 className="text-[11px] font-bold text-[#17365D] uppercase tracking-wider truncate">
                  Gases e Quantidades
                </h3>
              </div>
              <span className="text-[11px] font-bold text-[#17365D] tabular-nums shrink-0">
                {items.length} {items.length === 1 ? 'item' : 'itens'}
              </span>
            </div>

            {/* Lista de Itens de Gás */}
            <div className="space-y-2">
              {resolvedItems.map((item, idx) => (
                <div
                  key={item.uid}
                  className="bg-white rounded-xl border border-slate-200/90 p-2.5 sm:p-3 shadow-2xs space-y-2"
                >
                  {/* Barra Superior do Item */}
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-bold text-[#17365D]">
                        Gás #{idx + 1}
                      </span>
                      {item.gas && (
                        <span className="text-[11px] text-slate-500 truncate">
                          · {item.gas.code} · {item.convertedQuantity} {item.convertedUnitLabel}
                        </span>
                      )}
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveGasItem(item.uid)}
                        className="min-h-[30px] px-2 py-0.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors flex items-center gap-1 cursor-pointer shrink-0 touch-manipulation"
                        title={`Remover Gás #${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remover</span>
                      </button>
                    )}
                  </div>

                  {/* Seleção de Gás + Fornecedor */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-2 min-w-0">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Gás <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={item.gasId}
                        onChange={e => handleItemGasChange(item.uid, e.target.value)}
                        required
                        className="w-full max-w-full h-10 min-h-[40px] px-2.5 py-1.5 text-base sm:text-sm bg-white border border-slate-300 rounded-xl focus:border-[#17365D] focus:ring-2 focus:ring-sky-500/20 outline-none font-medium text-slate-800 transition-all truncate"
                      >
                        <option value="">Selecionar gás...</option>
                        {supplierGroups.map(([supp, gases]) => (
                          <optgroup key={supp} label={supp}>
                            {gases.map(g => (
                              <option key={g.id} value={g.id}>
                                {g.fullName}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Fornecedor
                      </label>
                      <div className="flex items-center gap-1.5 px-2.5 h-10 min-h-[40px] bg-slate-100 border border-slate-200 rounded-xl text-slate-700 text-xs sm:text-sm font-bold">
                        <Flame className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        <span className="truncate">
                          {item.gas ? item.gas.supplier : '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quantidade, Unidade, Fator e Convertido */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                    {/* Steppers + Quantidade */}
                    <div className="sm:col-span-5 space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-700">
                        Quantidade <span className="text-rose-500">*</span>
                      </label>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleItemStepQuantity(item.uid, -1)}
                          className="w-10 h-10 min-h-[40px] rounded-xl bg-slate-50 border border-slate-300 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-700 font-bold shrink-0 cursor-pointer touch-manipulation"
                          title="Diminuir quantidade (-1)"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>

                        <input
                          type="number"
                          inputMode="decimal"
                          enterKeyHint="done"
                          min="0.1"
                          step="any"
                          value={item.quantity}
                          onChange={e =>
                            handleItemQuantityChange(
                              item.uid,
                              e.target.value === '' ? '' : parseFloat(e.target.value)
                            )
                          }
                          required
                          className={`flex-1 min-w-0 px-2 py-1.5 text-center text-base font-bold font-mono tabular-nums rounded-xl outline-none transition-all h-10 min-h-[40px] ${
                            !item.isQtyValid
                              ? 'border-2 border-rose-500 bg-rose-50/50 text-rose-900'
                              : 'border-2 border-emerald-500 bg-white text-slate-900'
                          }`}
                        />

                        <button
                          type="button"
                          onClick={() => handleItemStepQuantity(item.uid, 1)}
                          className="w-10 h-10 min-h-[40px] rounded-xl bg-slate-50 border border-slate-300 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-700 font-bold shrink-0 cursor-pointer touch-manipulation"
                          title="Aumentar quantidade (+1)"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Lotes rápidos */}
                      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                        <span className="text-[11px] text-slate-400 font-medium shrink-0">
                          Lotes:
                        </span>
                        {[1, 2, 4, 6, 8, 12, 16].map(val => (
                          <button
                            type="button"
                            key={val}
                            onClick={() => handleItemQuantityChange(item.uid, val)}
                            className={`min-h-[28px] min-w-[28px] px-1.5 rounded-md text-[11px] font-mono font-bold transition-all shrink-0 cursor-pointer active:scale-95 touch-manipulation ${
                              Number(item.quantity) === val
                                ? 'bg-[#17365D] text-white shadow-xs'
                                : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Unidade de Medida */}
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Unidade <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={item.unit}
                        onChange={e =>
                          handleItemUnitChange(item.uid, e.target.value as UnitType)
                        }
                        required
                        className="w-full h-10 min-h-[40px] px-2.5 py-1.5 text-base sm:text-sm bg-white border border-slate-300 rounded-xl focus:border-[#17365D] outline-none font-semibold text-slate-800 transition-all"
                      >
                        {selectedCompany.units.map(u => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Fator e Convertido */}
                    <div className="sm:col-span-4 grid grid-cols-2 gap-1.5 sm:pt-6">
                      <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl h-10 min-h-[40px]">
                        <span className="text-[11px] text-slate-500 font-medium">Fator</span>
                        <span className="text-xs font-bold font-mono text-[#17365D] tabular-nums">
                          × {item.factor}
                        </span>
                      </div>
                      <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#17365D] text-white rounded-xl h-10 min-h-[40px]">
                        <span className="text-[11px] text-sky-200 font-medium">Total</span>
                        <span className="text-xs font-bold font-mono tabular-nums text-emerald-300">
                          {item.convertedQuantity} {item.convertedUnitLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Botão para adicionar outro gás (somente após selecionar gás e quantidade do item atual) */}
            {canAddAnotherGas && (
              <button
                type="button"
                onClick={handleAddGasItem}
                className="w-full min-h-[40px] px-3 py-2 bg-white hover:bg-sky-50 text-[#17365D] border-2 border-dashed border-sky-300 hover:border-[#17365D] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-[0.99] cursor-pointer touch-manipulation animate-fade-in"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar outro gás</span>
              </button>
            )}

            {/* Resumo Consolidado quando houver 2+ itens */}
            {items.length > 1 && (
              <div className="p-2.5 bg-[#17365D] text-white rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Calculator className="w-4 h-4 text-sky-300 shrink-0" />
                  <span className="text-xs font-semibold truncate">
                    Total ({items.length} gases)
                  </span>
                </div>
                <span className="text-sm font-bold font-mono tabular-nums text-emerald-300 shrink-0">
                  {totalConvertedSum}
                </span>
              </div>
            )}
          </div>

          {/* Seção 3: Setor & Responsável */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Setor <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={sector}
                  onChange={e => setSector(e.target.value as SectorType)}
                  required
                  className="w-full h-10 min-h-[40px] pl-9 pr-3 py-1.5 text-base sm:text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800 transition-all"
                >
                  {selectedCompany.sectors.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Responsável <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  enterKeyHint="done"
                  placeholder="Nome do conferente"
                  value={responsiblePerson}
                  onChange={e => setResponsiblePerson(e.target.value)}
                  required
                  className={`w-full h-10 min-h-[40px] pl-9 pr-8 py-1.5 text-base sm:text-sm bg-slate-50 border rounded-xl outline-none transition-all ${
                    responsiblePerson.trim()
                      ? 'border-emerald-500 bg-emerald-50/20 text-slate-900'
                      : 'border-slate-300 focus:bg-white focus:border-[#17365D]'
                  }`}
                />
                {responsiblePerson.trim() && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
            </div>
          </div>

          {/* Seção 4: Conferência (Apenas Conforme ou Não conforme) */}
          <div className="border-t border-slate-200 pt-2.5 space-y-1.5">
            <h3 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5 text-[#17365D]" />
              <span>Conferência</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {/* 1. Quantidade */}
              <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-1.5">
                <span className="text-xs font-bold text-slate-800">Quantidade</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Conforme', 'Não conforme'] as QuantityCheck[]).map(status => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => setQuantityCheck(status)}
                      className={`min-h-[36px] px-1.5 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition-all text-center cursor-pointer touch-manipulation ${
                        quantityCheck === status
                          ? status === 'Conforme'
                            ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-600/30'
                            : 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-600/30'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Embalagens */}
              <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-1.5">
                <span className="text-xs font-bold text-slate-800">
                  Embalagens
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Conforme', 'Não conforme'] as PackageCondition[]).map(status => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => setPackageCondition(status)}
                      className={`min-h-[36px] px-1.5 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition-all text-center cursor-pointer touch-manipulation ${
                        packageCondition === status
                          ? status === 'Conforme'
                            ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-600/30'
                            : 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-600/30'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Documentação */}
              <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-1.5">
                <span className="text-xs font-bold text-slate-800">Documentação</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Conforme', 'Não conforme'] as DocCheck[]).map(status => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => setDocCheck(status)}
                      className={`min-h-[36px] px-1.5 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition-all text-center cursor-pointer touch-manipulation ${
                        docCheck === status
                          ? status === 'Conforme'
                            ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-600/30'
                            : 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-600/30'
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

          {/* Seção 5 & 6: Observações e Foto lado a lado no desktop */}
          <div className="border-t border-slate-200 pt-2.5 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
            {/* Observações */}
            <div className="md:col-span-7">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Observações
              </label>
              <textarea
                rows={2}
                value={observations}
                onChange={e => setObservations(e.target.value)}
                placeholder="Opcional..."
                className="w-full min-h-[56px] px-2.5 py-1.5 text-base sm:text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none transition-all resize-y"
              />
            </div>

            {/* Foto */}
            <div className="md:col-span-5">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-[#17365D]" />
                  <span>Foto</span>
                </label>
                {photoDataUrl && (
                  <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Anexada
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
                <div className="p-2 bg-sky-50 border border-sky-200 rounded-xl mb-2 flex items-center justify-center gap-2 text-xs font-semibold text-sky-800">
                  <div className="w-4 h-4 border-2 border-sky-600 border-t-transparent rounded-full animate-spin" />
                  <span>Processando foto...</span>
                </div>
              )}

              {photoDataUrl ? (
                <div className="relative rounded-xl border border-slate-300 overflow-hidden bg-slate-900 shadow-sm">
                  <img
                    src={photoDataUrl}
                    alt="Foto do recebimento"
                    className="w-full h-32 object-cover"
                  />

                  <div className="p-1.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsCameraModalOpen(true)}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-semibold active:scale-95 transition-all cursor-pointer min-h-[36px]"
                    >
                      <Camera className="w-3.5 h-3.5 text-sky-300" />
                      <span>Câmera</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold active:scale-95 transition-all cursor-pointer min-h-[36px]"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Galeria</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoDataUrl('')}
                      className="flex items-center justify-center p-1.5 bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg active:scale-95 transition-all cursor-pointer min-h-[36px] min-w-[36px]"
                      title="Remover foto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCameraModalOpen(true)}
                    className="px-2.5 py-2 border-2 border-dashed border-sky-300 hover:border-[#17365D] rounded-xl bg-sky-50/60 hover:bg-sky-50 transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[56px] active:scale-[0.99] touch-manipulation"
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#17365D] text-white flex items-center justify-center shrink-0">
                      <Camera className="w-3.5 h-3.5 text-sky-200" />
                    </div>
                    <span className="text-xs font-bold text-[#17365D]">Câmera</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="px-2.5 py-2 border-2 border-dashed border-slate-300 hover:border-slate-400 rounded-xl bg-slate-50 hover:bg-slate-100/60 transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[56px] active:scale-[0.99] touch-manipulation"
                  >
                    <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                      <ImageIcon className="w-3.5 h-3.5 text-slate-600" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">Galeria</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Barra de Envio Principal — Fixa na Zona do Polegar no Mobile */}
          <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3.5 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(15,23,42,0.08)] sm:static sm:z-auto sm:bg-transparent sm:backdrop-blur-none sm:px-0 sm:pb-0 sm:pt-1 sm:border-t-0 sm:shadow-none flex items-center justify-between sm:justify-end gap-3">
            <div className="sm:hidden min-w-0">
              <span className="text-[11px] font-semibold text-slate-500 block leading-tight">
                {resolvedItems.filter(i => i.gas).length > 0
                  ? `${resolvedItems.filter(i => i.gas).length} ${resolvedItems.filter(i => i.gas).length === 1 ? 'gás' : 'gases'}`
                  : 'Selecione o gás'}
              </span>
              <span className="text-sm font-extrabold font-mono text-[#17365D] tabular-nums block leading-tight">
                {totalConvertedSum > 0 ? `${totalConvertedSum} m³` : '—'}
              </span>
            </div>

            <button
              type="submit"
              disabled={saveState === 'saving' || !areAllItemsValid || !dateTimeValidation.isValid}
              className="px-5 py-2.5 bg-[#17365D] hover:bg-[#0D213A] active:scale-[0.98] text-white font-bold text-sm rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer flex-1 sm:flex-none sm:w-auto min-h-[44px] touch-manipulation"
            >
              {saveState === 'saving' ? (
                <>
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                  <span>Gravando...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-sky-300" />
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
        onCapture={watermarked => setPhotoDataUrl(watermarked)}
        companyName={selectedCompany.displayName}
        invoiceNumber={invoiceNumber}
        gasName={watermarkGasSummary}
        responsiblePerson={responsiblePerson}
      />

      {/* Modal de Animação ao Salvar */}
      <SaveSuccessAnimationModal
        isOpen={isSuccessAnimOpen}
        saveState={saveState}
        savedSummary={savedReceiptSummary}
        canAccessAdmin={isMasterAuthenticated}
        onClose={() => setIsSuccessAnimOpen(false)}
        onNewReceipt={() => {
          setIsSuccessAnimOpen(false);
          setSaveState('idle');
        }}
        onGoToDashboard={() => {
          setIsSuccessAnimOpen(false);
          goToAdminSection('dashboard');
        }}
      />
    </div>
  );
};
