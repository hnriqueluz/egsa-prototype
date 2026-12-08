import React, { useState, useEffect, useMemo } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { calculateCompanyConversion, getConvertedUnitLabel } from '../data/companies';
import { reconcileCatalogWithReceipts } from '../utils/syncGasCatalogFromReceipts';
import {
  CompanyId,
  CompanyProfile,
  CompanyConfigOverride,
  GasItem,
  CompanyConversionException,
  UnitType
} from '../types';
import {
  Sliders,
  Plus,
  Search,
  Save,
  RotateCcw,
  RefreshCw,
  Edit3,
  Power,
  Trash2,
  Calculator,
  Building2,
  Flame,
  CheckCircle2,
  AlertTriangle,
  X,
  Layers
} from 'lucide-react';

type ControlSubTab = 'catalog' | 'conversion' | 'structure';

const cloneConfigFromProfile = (profile: CompanyProfile): CompanyConfigOverride => ({
  companyId: profile.id,
  gasCatalog: profile.gasCatalog.map(g => ({ ...g, active: g.active !== false })),
  suppliers: [...profile.suppliers],
  sectors: [...profile.sectors],
  units: [...profile.units],
  defaultUnit: profile.defaultUnit,
  defaultSector: profile.defaultSector,
  conversionRules: {
    unitFactors: { ...profile.conversionRules.unitFactors },
    itemExceptions: profile.conversionRules.itemExceptions.map(ex => ({
      ...ex,
      matchKeywords: [...ex.matchKeywords]
    })),
    generalRuleNote: profile.conversionRules.generalRuleNote
  }
});

export const CentralDeControle: React.FC = () => {
  const {
    companies,
    selectedCompany,
    selectCompany,
    allReceipts,
    hasCompanyOverride,
    saveCompanyConfig,
    resetCompanyConfig,
    showToast
  } = useGasReceipts();

  const [editingCompanyId, setEditingCompanyId] = useState<CompanyId>(selectedCompany.id);
  const activeProfile = useMemo(
    () => companies.find(c => c.id === editingCompanyId) || selectedCompany,
    [companies, editingCompanyId, selectedCompany]
  );

  const [subTab, setSubTab] = useState<ControlSubTab>('catalog');
  const [draft, setDraft] = useState<CompanyConfigOverride>(() => cloneConfigFromProfile(activeProfile));
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Filtros do catálogo
  const [catalogSearch, setCatalogSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Modal de criação/edição de gás
  const [isGasModalOpen, setIsGasModalOpen] = useState(false);
  const [editingGasId, setEditingGasId] = useState<string | null>(null);
  const [gasFormCode, setGasFormCode] = useState('');
  const [gasFormName, setGasFormName] = useState('');
  const [gasFormFullName, setGasFormFullName] = useState('');
  const [gasFormSupplier, setGasFormSupplier] = useState('');
  const [gasFormNewSupplier, setGasFormNewSupplier] = useState('');
  const [gasFormDefaultUnit, setGasFormDefaultUnit] = useState<UnitType>('Cilindros');
  const [gasFormActive, setGasFormActive] = useState(true);
  const [gasFormError, setGasFormError] = useState('');

  // Modal de confirmação de reset
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // Inputs de estrutura (fornecedor, setor, unidade)
  const [newSupplierInput, setNewSupplierInput] = useState('');
  const [newSectorInput, setNewSectorInput] = useState('');
  const [newUnitInput, setNewUnitInput] = useState('');
  const [newUnitFactorInput, setNewUnitFactorInput] = useState('1');

  // Nova exceção de conversão
  const [newExRef, setNewExRef] = useState('');
  const [newExKeywords, setNewExKeywords] = useState('');
  const [newExFactor, setNewExFactor] = useState('1');
  const [newExApplication, setNewExApplication] = useState('');

  // Simulador ao vivo
  const [simGasId, setSimGasId] = useState('');
  const [simUnit, setSimUnit] = useState<UnitType>(activeProfile.defaultUnit);
  const [simQty, setSimQty] = useState<number>(1);

  // Sincroniza o draft quando troca a empresa editada ou após salvar/resetar
  useEffect(() => {
    setDraft(cloneConfigFromProfile(activeProfile));
    setIsDirty(false);
    setSimGasId(activeProfile.gasCatalog[0]?.id || '');
    setSimUnit(activeProfile.defaultUnit);
  }, [activeProfile]);

  const updateDraft = (updater: (prev: CompanyConfigOverride) => CompanyConfigOverride) => {
    setDraft(prev => updater(prev));
    setIsDirty(true);
  };

  // Perfil temporário construído com o draft atual para o simulador e cálculos na tabela
  const draftProfilePreview = useMemo(
    () => ({
      ...activeProfile,
      gasCatalog: draft.gasCatalog,
      suppliers: draft.suppliers,
      sectors: draft.sectors,
      units: draft.units,
      defaultUnit: draft.defaultUnit,
      defaultSector: draft.defaultSector,
      conversionRules: draft.conversionRules
    }),
    [activeProfile, draft]
  );

  const filteredGases = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return draft.gasCatalog.filter(g => {
      const isActive = g.active !== false;
      if (statusFilter === 'active' && !isActive) return false;
      if (statusFilter === 'inactive' && isActive) return false;
      if (!q) return true;
      return (
        g.code.toLowerCase().includes(q) ||
        g.name.toLowerCase().includes(q) ||
        g.fullName.toLowerCase().includes(q) ||
        g.supplier.toLowerCase().includes(q)
      );
    });
  }, [draft.gasCatalog, catalogSearch, statusFilter]);

  const activeGasesCount = useMemo(
    () => draft.gasCatalog.filter(g => g.active !== false).length,
    [draft.gasCatalog]
  );
  const inactiveGasesCount = draft.gasCatalog.length - activeGasesCount;

  // Abrir modal para novo gás
  const openCreateGasModal = () => {
    setEditingGasId(null);
    setGasFormCode('');
    setGasFormName('');
    setGasFormFullName('');
    setGasFormSupplier(draft.suppliers[0] || '');
    setGasFormNewSupplier('');
    setGasFormDefaultUnit(draft.defaultUnit || draft.units[0] || 'Cilindros');
    setGasFormActive(true);
    setGasFormError('');
    setIsGasModalOpen(true);
  };

  // Abrir modal para editar gás
  const openEditGasModal = (gas: GasItem) => {
    setEditingGasId(gas.id);
    setGasFormCode(gas.code);
    setGasFormName(gas.name);
    setGasFormFullName(gas.fullName);
    setGasFormSupplier(gas.supplier);
    setGasFormNewSupplier('');
    setGasFormDefaultUnit(gas.defaultUnit);
    setGasFormActive(gas.active !== false);
    setGasFormError('');
    setIsGasModalOpen(true);
  };

  const handleSaveGasModal = (e: React.FormEvent) => {
    e.preventDefault();
    setGasFormError('');

    const codeClean = gasFormCode.trim().toUpperCase();
    const nameClean = gasFormName.trim().toUpperCase();
    const chosenSupplier =
      gasFormSupplier === '__NEW__' ? gasFormNewSupplier.trim() : gasFormSupplier.trim();

    if (!codeClean || !nameClean) {
      setGasFormError('Informe o código e o nome do gás.');
      return;
    }

    if (!chosenSupplier) {
      setGasFormError('Selecione ou informe um fornecedor.');
      return;
    }

    const fullNameFinal =
      gasFormFullName.trim().toUpperCase() || `${codeClean} - ${nameClean}`;

    const duplicateCode = draft.gasCatalog.some(
      g => g.code.toUpperCase() === codeClean && g.id !== editingGasId
    );
    if (duplicateCode) {
      setGasFormError(`Já existe um gás cadastrado com o código "${codeClean}".`);
      return;
    }

    updateDraft(prev => {
      const nextSuppliers = prev.suppliers.includes(chosenSupplier)
        ? prev.suppliers
        : [...prev.suppliers, chosenSupplier];

      if (editingGasId) {
        return {
          ...prev,
          suppliers: nextSuppliers,
          gasCatalog: prev.gasCatalog.map(g =>
            g.id === editingGasId
              ? {
                  ...g,
                  code: codeClean,
                  name: nameClean,
                  fullName: fullNameFinal,
                  supplier: chosenSupplier,
                  defaultUnit: gasFormDefaultUnit,
                  active: gasFormActive
                }
              : g
          )
        };
      }

      const newGas: GasItem = {
        id: `${prev.companyId.toLowerCase()}-${codeClean.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString().slice(-4)}`,
        code: codeClean,
        name: nameClean,
        fullName: fullNameFinal,
        supplier: chosenSupplier,
        defaultUnit: gasFormDefaultUnit,
        active: gasFormActive
      };

      return {
        ...prev,
        suppliers: nextSuppliers,
        gasCatalog: [...prev.gasCatalog, newGas]
      };
    });

    setIsGasModalOpen(false);
    showToast(
      editingGasId
        ? `Gás ${codeClean} atualizado no rascunho. Clique em "Salvar Alterações" para publicar.`
        : `Gás ${codeClean} adicionado ao rascunho. Clique em "Salvar Alterações" para publicar.`,
      'info'
    );
  };

  const handleToggleGasActive = (gasId: string) => {
    updateDraft(prev => ({
      ...prev,
      gasCatalog: prev.gasCatalog.map(g =>
        g.id === gasId ? { ...g, active: g.active === false } : g
      )
    }));
  };

  const handleDeleteGas = (gasId: string) => {
    updateDraft(prev => ({
      ...prev,
      gasCatalog: prev.gasCatalog.filter(g => g.id !== gasId)
    }));
  };

  // Salvar configurações completas no PostgreSQL + Contexto
  const handlePersistConfig = async () => {
    setIsSaving(true);
    try {
      await saveCompanyConfig(editingCompanyId, draft);
      setIsDirty(false);
    } catch {
      // Toast já exibido pelo contexto; mantém isDirty ativo para nova tentativa
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmReset = async () => {
    setIsResetModalOpen(false);
    setIsSaving(true);
    try {
      await resetCompanyConfig(editingCompanyId);
      setIsDirty(false);
    } catch {
      // Toast já exibido pelo contexto
    } finally {
      setIsSaving(false);
    }
  };

  // Handlers de conversão
  const handleUnitFactorChange = (unitName: string, rawVal: string) => {
    const parsed = parseFloat(rawVal);
    updateDraft(prev => ({
      ...prev,
      conversionRules: {
        ...prev.conversionRules,
        unitFactors: {
          ...prev.conversionRules.unitFactors,
          [unitName]: isNaN(parsed) || parsed <= 0 ? 1 : parsed
        }
      }
    }));
  };

  const handleAddException = (e: React.FormEvent) => {
    e.preventDefault();
    const keywords = newExKeywords
      .split(',')
      .map(k => k.trim().toUpperCase())
      .filter(Boolean);
    const factorNum = parseFloat(newExFactor);

    if (!newExRef.trim() || keywords.length === 0 || isNaN(factorNum) || factorNum <= 0) {
      showToast('Preencha referência, palavras-chave e um fator numérico maior que zero.', 'error');
      return;
    }

    const newRule: CompanyConversionException = {
      itemReference: newExRef.trim(),
      matchKeywords: keywords,
      factor: factorNum,
      application: newExApplication.trim() || `Regra personalizada (${keywords.join(', ')})`
    };

    updateDraft(prev => ({
      ...prev,
      conversionRules: {
        ...prev.conversionRules,
        itemExceptions: [...prev.conversionRules.itemExceptions, newRule]
      }
    }));

    setNewExRef('');
    setNewExKeywords('');
    setNewExFactor('1');
    setNewExApplication('');
  };

  const handleUpdateException = (
    idx: number,
    patch: Partial<CompanyConversionException>
  ) => {
    updateDraft(prev => ({
      ...prev,
      conversionRules: {
        ...prev.conversionRules,
        itemExceptions: prev.conversionRules.itemExceptions.map((ex, i) =>
          i === idx ? { ...ex, ...patch } : ex
        )
      }
    }));
  };

  const handleRemoveException = (idx: number) => {
    updateDraft(prev => ({
      ...prev,
      conversionRules: {
        ...prev.conversionRules,
        itemExceptions: prev.conversionRules.itemExceptions.filter((_, i) => i !== idx)
      }
    }));
  };

  const handleSyncFromReceipts = () => {
    const result = reconcileCatalogWithReceipts(draftProfilePreview, allReceipts, {
      onlyReplacePlaceholders: false
    });

    if (!result.changed) {
      showToast('Catálogo já está sincronizado com os códigos da tabela.', 'info');
      return;
    }

    updateDraft(prev => ({
      ...prev,
      gasCatalog: result.catalog,
      suppliers: result.suppliers
    }));

    const parts: string[] = [];
    if (result.updatedCount > 0) parts.push(`${result.updatedCount} código(s) atualizado(s)`);
    if (result.addedCount > 0) parts.push(`${result.addedCount} item(ns) adicionado(s)`);
    showToast(`${parts.join(' e ')} da tabela. Clique em Salvar Alterações para gravar.`, 'success');
  };

  // Simulador ao vivo
  const simGas =
    draft.gasCatalog.find(g => g.id === simGasId) || draft.gasCatalog[0] || null;
  const simResult = calculateCompanyConversion(
    simGas?.fullName || '',
    simUnit,
    simQty || 0,
    draftProfilePreview
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho da Central de Controle */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#17365D] text-sky-300 flex items-center justify-center shrink-0">
            <Sliders className="w-4.5 h-4.5" />
          </div>
          <h2 className="text-lg font-bold text-[#17365D]">
            Central de Controle
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isDirty && (
            <span className="text-xs font-semibold text-amber-700 flex items-center gap-1.5 mr-1">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Alterações não salvas
            </span>
          )}

          {hasCompanyOverride(editingCompanyId) && (
            <button
              type="button"
              onClick={() => setIsResetModalOpen(true)}
              disabled={isSaving}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar Padrão</span>
            </button>
          )}

          {isDirty && (
            <button
              type="button"
              onClick={() => {
                setDraft(cloneConfigFromProfile(activeProfile));
                setIsDirty(false);
              }}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
            >
              Descartar
            </button>
          )}

          <button
            type="button"
            onClick={handlePersistConfig}
            disabled={!isDirty || isSaving}
            className="px-4 py-2 text-xs font-bold text-white bg-[#17365D] hover:bg-[#0D213A] disabled:opacity-45 rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4 text-sky-300" />
            <span>{isSaving ? 'Salvando...' : 'Salvar Alterações'}</span>
          </button>
        </div>
      </div>

      {/* Seletor de Unidade de Negócio na Central de Controle */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {companies.map(c => {
            const isEditing = c.id === editingCompanyId;
            const isCustomized = hasCompanyOverride(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setEditingCompanyId(c.id);
                  if (c.id !== selectedCompany.id) {
                    selectCompany(c.id);
                  }
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer border ${
                  isEditing
                    ? 'bg-[#17365D] text-white border-[#17365D] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Building2 className={`w-3.5 h-3.5 ${isEditing ? 'text-sky-300' : 'text-slate-400'}`} />
                <span>{c.shortName}</span>
                <span className={`text-[10px] font-mono ${isEditing ? 'text-sky-200' : 'text-slate-400'}`}>
                  ({c.gasCatalog.filter(g => g.active !== false).length})
                </span>
                {isCustomized && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isEditing ? 'bg-emerald-300' : 'bg-emerald-500'}`}
                    title="Possui configurações personalizadas"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Sub-navegação da Central de Controle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setSubTab('catalog')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'catalog'
                ? 'bg-white text-[#17365D] shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Catálogo de Gases ({draft.gasCatalog.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('conversion')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'conversion'
                ? 'bg-white text-[#17365D] shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Regras de Conversão</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('structure')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'structure'
                ? 'bg-white text-[#17365D] shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Fornecedores & Setores</span>
          </button>
        </div>
      </div>

      {/* SUB-ABA 1: CATÁLOGO DE GASES */}
      {subTab === 'catalog' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[260px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={e => setCatalogSearch(e.target.value)}
                  placeholder="Buscar por código, gás ou fornecedor..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none"
                />
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {(
                  [
                    { id: 'all', label: `Todos (${draft.gasCatalog.length})` },
                    { id: 'active', label: `Ativos (${activeGasesCount})` },
                    { id: 'inactive', label: `Inativos (${inactiveGasesCount})` }
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                      statusFilter === tab.id
                        ? 'bg-white text-[#17365D] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <button
                type="button"
                onClick={handleSyncFromReceipts}
                className="px-3.5 py-2 bg-sky-50 hover:bg-sky-100 text-[#17365D] border border-sky-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Sincronizar códigos dos gases a partir dos registros da tabela"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sincronizar da Tabela</span>
              </button>

              <button
                type="button"
                onClick={openCreateGasModal}
                className="px-4 py-2 bg-[#17365D] hover:bg-[#0D213A] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-sky-300" />
                <span>Novo Gás</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Nome / Descrição</th>
                  <th className="py-3 px-4">Fornecedor</th>
                  <th className="py-3 px-4">Unidade Padrão</th>
                  <th className="py-3 px-4 text-right">Fator Atual</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGases.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      Nenhum gás encontrado para o filtro aplicado.
                    </td>
                  </tr>
                ) : (
                  filteredGases.map(gas => {
                    const isActive = gas.active !== false;
                    const sim = calculateCompanyConversion(
                      gas.fullName,
                      gas.defaultUnit,
                      1,
                      draftProfilePreview
                    );
                    return (
                      <tr
                        key={gas.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          !isActive ? 'bg-slate-50/50 opacity-75' : ''
                        }`}
                      >
                        <td className="py-3 px-4 font-mono font-bold text-[#17365D] whitespace-nowrap">
                          {gas.code}
                        </td>
                        <td className="py-3 px-4 max-w-md">
                          <span className="font-semibold text-slate-900 block truncate">
                            {gas.name}
                          </span>
                          <span className="text-[11px] text-slate-500 block truncate">
                            {gas.fullName}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700 whitespace-nowrap">
                          {gas.supplier}
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {gas.defaultUnit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-800 tabular-nums whitespace-nowrap">
                          × {sim.factor} ({getConvertedUnitLabel(gas.defaultUnit, sim.factor)})
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-semibold ${
                              isActive ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {isActive ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditGasModal(gas)}
                              className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
                              title="Editar cadastro"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleGasActive(gas.id)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isActive
                                  ? 'hover:bg-amber-100 text-amber-700'
                                  : 'hover:bg-emerald-100 text-emerald-700'
                              }`}
                              title={isActive ? 'Inativar gás no formulário' : 'Reativar gás'}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteGas(gas.id)}
                              className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                              title="Remover do catálogo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-ABA 2: CALIBRAÇÃO DE REGRAS DE CONVERSÃO */}
      {subTab === 'conversion' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Coluna Esquerda: Multiplicadores e Exceções */}
          <div className="xl:col-span-8 space-y-6">
            {/* Multiplicadores por Unidade */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <h3 className="text-sm font-bold text-[#17365D]">
                Multiplicadores por Unidade
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(draft.conversionRules.unitFactors).map(([unitKey, factorVal]) => (
                  <div
                    key={unitKey}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                  >
                    <label className="text-xs font-bold text-slate-700 block">
                      {unitKey}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-mono text-slate-400">×</span>
                      <input
                        type="number"
                        min="0.01"
                        step="any"
                        value={factorVal}
                        onChange={e => handleUnitFactorChange(unitKey, e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm font-mono font-bold tabular-nums bg-white border border-slate-300 rounded-lg focus:border-[#17365D] outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Regra exibida no formulário
                </label>
                <textarea
                  rows={2}
                  value={draft.conversionRules.generalRuleNote}
                  onChange={e =>
                    updateDraft(prev => ({
                      ...prev,
                      conversionRules: {
                        ...prev.conversionRules,
                        generalRuleNote: e.target.value
                      }
                    }))
                  }
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#17365D] outline-none"
                />
              </div>
            </div>

            {/* Exceções Prioritárias */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <h3 className="text-sm font-bold text-[#17365D]">
                Exceções por Gás
              </h3>

              <div className="space-y-2.5">
                {draft.conversionRules.itemExceptions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                    Nenhuma exceção cadastrada para esta unidade de negócio.
                  </p>
                ) : (
                  draft.conversionRules.itemExceptions.map((ex, idx) => (
                    <div
                      key={`${ex.itemReference}-${idx}`}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                    >
                      <div className="lg:col-span-3">
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                          Referência
                        </label>
                        <input
                          type="text"
                          value={ex.itemReference}
                          onChange={e =>
                            handleUpdateException(idx, { itemReference: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="lg:col-span-4">
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                          Palavras-chave (separadas por vírgula)
                        </label>
                        <input
                          type="text"
                          value={ex.matchKeywords.join(', ')}
                          onChange={e =>
                            handleUpdateException(idx, {
                              matchKeywords: e.target.value
                                .split(',')
                                .map(s => s.trim().toUpperCase())
                                .filter(Boolean)
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                          Fator
                        </label>
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          value={ex.factor}
                          onChange={e => {
                            const num = parseFloat(e.target.value);
                            handleUpdateException(idx, {
                              factor: isNaN(num) || num <= 0 ? 1 : num
                            });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-mono font-bold tabular-nums bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                          Aplicação
                        </label>
                        <input
                          type="text"
                          value={ex.application}
                          onChange={e =>
                            handleUpdateException(idx, { application: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="lg:col-span-1 flex justify-end pt-4 lg:pt-0">
                        <button
                          type="button"
                          onClick={() => handleRemoveException(idx)}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Remover exceção"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Formulário para nova exceção */}
              <form
                onSubmit={handleAddException}
                className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-3">
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Referência
                  </label>
                  <input
                    type="text"
                    value={newExRef}
                    onChange={e => setNewExRef(e.target.value)}
                    placeholder="Ex: GLP P20"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Palavras-chave (AND)
                  </label>
                  <input
                    type="text"
                    value={newExKeywords}
                    onChange={e => setNewExKeywords(e.target.value)}
                    placeholder="Ex: EMPILHADEIRA, P20"
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Fator
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={newExFactor}
                    onChange={e => setNewExFactor(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-3 flex gap-2">
                  <button
                    type="submit"
                    className="w-full px-3 py-2 bg-[#17365D] hover:bg-[#0D213A] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar Regra</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Coluna Direita: Simulador de Conversão ao Vivo */}
          <div className="xl:col-span-4 bg-[#17365D] text-white rounded-2xl p-5 shadow-md space-y-4 sticky top-24">
            <div className="flex items-center gap-2 border-b border-white/15 pb-3">
              <Calculator className="w-4.5 h-4.5 text-sky-300" />
              <h3 className="text-sm font-bold">Simulador de Conversão</h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-sky-200 mb-1">
                  Gás para testar
                </label>
                <select
                  value={simGas?.id || ''}
                  onChange={e => {
                    const found = draft.gasCatalog.find(g => g.id === e.target.value);
                    setSimGasId(e.target.value);
                    if (found) setSimUnit(found.defaultUnit);
                  }}
                  className="w-full px-3 py-2 text-xs bg-[#0D213A] border border-white/20 rounded-xl text-white outline-none"
                >
                  {draft.gasCatalog.map(g => (
                    <option key={g.id} value={g.id}>
                      {g.fullName} {g.active === false ? '(Inativo)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-sky-200 mb-1">
                    Quantidade
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    value={simQty}
                    onChange={e => setSimQty(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm font-mono font-bold bg-[#0D213A] border border-white/20 rounded-xl text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-sky-200 mb-1">
                    Unidade
                  </label>
                  <select
                    value={simUnit}
                    onChange={e => setSimUnit(e.target.value as UnitType)}
                    className="w-full px-3 py-2 text-xs bg-[#0D213A] border border-white/20 rounded-xl text-white outline-none"
                  >
                    {draft.units.map(u => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0D213A] border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-sky-200">Fator aplicado:</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  × {simResult.factor}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2">
                <span className="text-xs text-sky-200">Total convertido:</span>
                <span className="text-xl font-extrabold font-mono text-emerald-300 tabular-nums">
                  {simResult.convertedQuantity} {getConvertedUnitLabel(simUnit, simResult.factor)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA 3: FORNECEDORES, SETORES & UNIDADES */}
      {subTab === 'structure' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Fornecedores Homologados */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#17365D]">Fornecedores Homologados</h3>
              <p className="text-xs text-slate-500">Agrupamento exibido no seletor de gases</p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSupplierInput}
                onChange={e => setNewSupplierInput(e.target.value)}
                placeholder="Nome do fornecedor..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl outline-none focus:border-[#17365D]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newSupplierInput.trim();
                  if (!val) return;
                  if (draft.suppliers.includes(val)) {
                    showToast('Fornecedor já cadastrado.', 'info');
                    return;
                  }
                  updateDraft(prev => ({ ...prev, suppliers: [...prev.suppliers, val] }));
                  setNewSupplierInput('');
                }}
                className="px-3 py-2 bg-[#17365D] text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Adicionar
              </button>
            </div>

            <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {draft.suppliers.map(supp => (
                <li
                  key={supp}
                  className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-white"
                >
                  <span className="font-semibold text-slate-800">{supp}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft(prev => ({
                        ...prev,
                        suppliers: prev.suppliers.filter(s => s !== supp)
                      }))
                    }
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Remover fornecedor"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Setores de Destino */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#17365D]">Setores de Destino</h3>
              <p className="text-xs text-slate-500">Áreas fabris disponíveis no recebimento</p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Setor padrão do formulário
              </label>
              <select
                value={draft.defaultSector}
                onChange={e => updateDraft(prev => ({ ...prev, defaultSector: e.target.value }))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl"
              >
                {draft.sectors.map(s => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSectorInput}
                onChange={e => setNewSectorInput(e.target.value)}
                placeholder="Novo setor..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl outline-none focus:border-[#17365D]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newSectorInput.trim();
                  if (!val) return;
                  if (draft.sectors.includes(val)) return;
                  updateDraft(prev => ({ ...prev, sectors: [...prev.sectors, val] }));
                  setNewSectorInput('');
                }}
                className="px-3 py-2 bg-[#17365D] text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Adicionar
              </button>
            </div>

            <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {draft.sectors.map(sec => (
                <li
                  key={sec}
                  className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-white"
                >
                  <span className="font-semibold text-slate-800">{sec}</span>
                  <button
                    type="button"
                    disabled={draft.sectors.length <= 1}
                    onClick={() =>
                      updateDraft(prev => {
                        const next = prev.sectors.filter(s => s !== sec);
                        return {
                          ...prev,
                          sectors: next,
                          defaultSector: prev.defaultSector === sec ? next[0] || '' : prev.defaultSector
                        };
                      })
                    }
                    className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                    title="Remover setor"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Unidades de Medida */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#17365D]">Unidades de Medida</h3>
              <p className="text-xs text-slate-500">Opções de medição e unidade padrão</p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Unidade padrão do formulário
              </label>
              <select
                value={draft.defaultUnit}
                onChange={e => updateDraft(prev => ({ ...prev, defaultUnit: e.target.value }))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl"
              >
                {draft.units.map(u => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newUnitInput}
                onChange={e => setNewUnitInput(e.target.value)}
                placeholder="Ex: Litros"
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl outline-none focus:border-[#17365D]"
              />
              <input
                type="number"
                min="0.01"
                step="any"
                value={newUnitFactorInput}
                onChange={e => setNewUnitFactorInput(e.target.value)}
                className="w-20 px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-xl"
                title="Fator base"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newUnitInput.trim();
                  const fac = parseFloat(newUnitFactorInput) || 1;
                  if (!val) return;
                  if (draft.units.includes(val)) return;
                  updateDraft(prev => ({
                    ...prev,
                    units: [...prev.units, val],
                    conversionRules: {
                      ...prev.conversionRules,
                      unitFactors: {
                        ...prev.conversionRules.unitFactors,
                        [val]: fac
                      }
                    }
                  }));
                  setNewUnitInput('');
                  setNewUnitFactorInput('1');
                }}
                className="px-3 py-2 bg-[#17365D] text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Add
              </button>
            </div>

            <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {draft.units.map(u => (
                <li
                  key={u}
                  className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-white"
                >
                  <span className="font-semibold text-slate-800">{u}</span>
                  <button
                    type="button"
                    disabled={draft.units.length <= 1}
                    onClick={() =>
                      updateDraft(prev => {
                        const next = prev.units.filter(x => x !== u);
                        return {
                          ...prev,
                          units: next,
                          defaultUnit: prev.defaultUnit === u ? next[0] || '' : prev.defaultUnit
                        };
                      })
                    }
                    className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                    title="Remover unidade"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Modal: Criar / Editar Gás */}
      {isGasModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm p-4 flex items-center justify-center animate-fade-in"
          onClick={() => setIsGasModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl animate-scale-up"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-[#17365D] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingGasId ? 'Editar Cadastro de Gás' : `Novo Gás — ${activeProfile.shortName}`}
              </h3>
              <button
                type="button"
                onClick={() => setIsGasModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGasModal} className="p-5 space-y-4 text-xs">
              {gasFormError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-semibold">
                  {gasFormError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Código *</label>
                  <input
                    type="text"
                    value={gasFormCode}
                    onChange={e => setGasFormCode(e.target.value)}
                    placeholder="Ex: GAS016"
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono uppercase focus:border-[#17365D] outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Nome do Gás *</label>
                  <input
                    type="text"
                    value={gasFormName}
                    onChange={e => setGasFormName(e.target.value)}
                    placeholder="Ex: ARGONIO 4.8"
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl uppercase focus:border-[#17365D] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Descrição Completa (opcional)
                </label>
                <input
                  type="text"
                  value={gasFormFullName}
                  onChange={e => setGasFormFullName(e.target.value)}
                  placeholder="Deixe em branco para gerar CÓDIGO - NOME automaticamente"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl uppercase focus:border-[#17365D] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fornecedor *</label>
                  <select
                    value={gasFormSupplier}
                    onChange={e => setGasFormSupplier(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:border-[#17365D] outline-none"
                  >
                    {draft.suppliers.map(s => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    <option value="__NEW__">+ Novo fornecedor...</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Unidade Padrão *</label>
                  <select
                    value={gasFormDefaultUnit}
                    onChange={e => setGasFormDefaultUnit(e.target.value as UnitType)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:border-[#17365D] outline-none"
                  >
                    {draft.units.map(u => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {gasFormSupplier === '__NEW__' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nome do Novo Fornecedor *
                  </label>
                  <input
                    type="text"
                    value={gasFormNewSupplier}
                    onChange={e => setGasFormNewSupplier(e.target.value)}
                    placeholder="Ex: Air Liquide"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:border-[#17365D] outline-none"
                  />
                </div>
              )}

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={gasFormActive}
                  onChange={e => setGasFormActive(e.target.checked)}
                  className="w-4 h-4 rounded text-[#17365D]"
                />
                <span className="font-semibold text-slate-700">
                  Gás ativo (disponível para seleção no formulário de pátio)
                </span>
              </label>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsGasModalOpen(false)}
                  className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#17365D] hover:bg-[#0D213A] text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-sky-300" />
                  <span>{editingGasId ? 'Aplicar Edição' : 'Adicionar ao Catálogo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação: Restaurar Padrão */}
      {isResetModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm p-4 flex items-center justify-center animate-fade-in"
          onClick={() => setIsResetModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-2xl animate-scale-up"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Restaurar Padrão Original de {activeProfile.shortName}?
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Todas as customizações de catálogo, inativações e regras de conversão desta unidade voltarão para a configuração inicial.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl cursor-pointer"
              >
                Sim, Restaurar Padrão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CentralDeControle;
