import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import {
  fetchSessionApi,
  loginMasterApi,
  logoutMasterApi,
  changeMasterPasswordApi,
  fetchPublicCompanyConfigsApi,
  createPublicReceiptApi,
  fetchReceiptsApi,
  updateReceiptApi,
  deleteReceiptApi,
  fetchCompanyConfigsApi,
  saveCompanyConfigApi,
  deleteCompanyConfigApi,
  SessionUser
} from '../data/apiClient';
import {
  GasReceipt,
  FilterState,
  ViewTab,
  AdminSection,
  MasterUser,
  AccessMode,
  CompanyId,
  CompanyProfile,
  CompanyConfigOverride
} from '../types';
import {
  COMPANY_PROFILES,
  COMPANY_LIST,
  getCompanyProfile,
  isValidCompanyId,
  mergeCompanyProfile,
  getReceiptItems
} from '../data/companies';
import { matchesPeriod } from '../utils/filterReceipts';
import { reconcileCatalogWithReceipts } from '../utils/syncGasCatalogFromReceipts';

export type AddReceiptInput = Omit<GasReceipt, 'id' | 'createdAt' | 'companyId'> & {
  companyId?: CompanyId;
  clientRequestId?: string;
};

interface GasReceiptContextType {
  companies: CompanyProfile[];
  selectedCompanyId: CompanyId;
  hasSelectedCompany: boolean;
  selectedCompany: CompanyProfile;
  getDynamicCompanyProfile: (companyId?: CompanyId | string | null) => CompanyProfile;
  hasCompanyOverride: (companyId: CompanyId) => boolean;
  selectCompany: (companyId: CompanyId) => void;
  saveCompanyConfig: (companyId: CompanyId, config: CompanyConfigOverride) => Promise<void>;
  resetCompanyConfig: (companyId: CompanyId) => Promise<void>;
  allReceipts: GasReceipt[];
  receipts: GasReceipt[];
  filteredReceipts: GasReceipt[];
  refreshReceipts: () => Promise<void>;
  activeTab: ViewTab;
  setActiveTab: (tab: ViewTab) => void;
  adminSection: AdminSection;
  setAdminSection: (section: AdminSection) => void;
  goToAdminSection: (section: AdminSection) => void;
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;
  addReceipt: (receiptData: AddReceiptInput) => Promise<string>;
  updateReceipt: (id: string, updatedData: Partial<GasReceipt>) => Promise<void>;
  deleteReceipt: (id: string) => Promise<void>;
  selectedReceiptForDetail: GasReceipt | null;
  setSelectedReceiptForDetail: (receipt: GasReceipt | null) => void;
  selectedReceiptForEdit: GasReceipt | null;
  setSelectedReceiptForEdit: (receipt: GasReceipt | null) => void;
  receiptToDelete: GasReceipt | null;
  setReceiptToDelete: (receipt: GasReceipt | null) => void;
  photoModalData: {
    url: string;
    title: string;
    subtitle: string;
    isPdf?: boolean;
    fileName?: string;
    companyName?: string;
  } | null;
  setPhotoModalData: (
    data: {
      url: string;
      title: string;
      subtitle: string;
      isPdf?: boolean;
      fileName?: string;
      companyName?: string;
    } | null
  ) => void;
  isSyncing: boolean;
  toastMessage: { text: string; type?: 'success' | 'info' | 'error' } | null;
  showToast: (text: string, type?: 'success' | 'info' | 'error') => void;
  authLoading: boolean;
  sessionUser: SessionUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  currentMasterUser: MasterUser | null;
  isMasterAuthenticated: boolean;
  loginMaster: (username: string, password: string) => Promise<SessionUser>;
  logoutMaster: () => Promise<void>;
  changeMasterPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  isMasterLoginModalOpen: boolean;
  openMasterLoginModal: (targetTab?: ViewTab | AdminSection) => void;
  closeMasterLoginModal: () => void;
  isMasterSecurityModalOpen: boolean;
  openMasterSecurityModal: () => void;
  closeMasterSecurityModal: () => void;
  pendingTabAfterLogin: ViewTab | null;
  pendingAdminSectionAfterLogin: AdminSection | null;
  accessMode: AccessMode;
  selectPatioMode: () => void;
  selectWelcomeMode: () => void;
}

const createInitialFilters = (companyId: CompanyId): FilterState => ({
  search: '',
  period: '',
  companyIds: [companyId],
  supplier: '',
  sector: '',
  gasType: '',
  quantityCheck: '',
  overallStatus: ''
});

const GasReceiptContext = createContext<GasReceiptContextType | undefined>(undefined);

const COMPANY_STORAGE_KEY = 'egsa_selected_company_v1';
const LEGACY_KEYS_TO_CLEAR = [
  'egsa_gas_receipts_v3',
  'egsa_deleted_receipt_ids_v2',
  'egsa_company_configs_v1',
  'egsa_master_session_v1'
];

function sortReceiptsDesc(list: GasReceipt[]): GasReceipt[] {
  return [...list].sort(
    (a, b) =>
      new Date(b.dateTime || b.createdAt).getTime() -
      new Date(a.dateTime || a.createdAt).getTime()
  );
}

export const GasReceiptProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedCompanyId, setSelectedCompanyId] = useState<CompanyId>(() => {
    try {
      const saved = localStorage.getItem(COMPANY_STORAGE_KEY);
      if (isValidCompanyId(saved)) {
        return saved;
      }
    } catch {
      // Ignorar erro de acesso ao localStorage
    }
    return 'EGSA';
  });

  const [companyOverrides, setCompanyOverrides] = useState<
    Partial<Record<CompanyId, CompanyConfigOverride>>
  >({});
  const [allReceipts, setAllReceipts] = useState<GasReceipt[]>([]);

  const [activeTabState, setActiveTabState] = useState<ViewTab>('formulario');
  const [adminSection, setAdminSection] = useState<AdminSection>('dashboard');
  const [filters, setFilters] = useState<FilterState>(() => createInitialFilters(selectedCompanyId));
  const [selectedReceiptForDetail, setSelectedReceiptForDetail] = useState<GasReceipt | null>(null);
  const [selectedReceiptForEdit, setSelectedReceiptForEdit] = useState<GasReceipt | null>(null);
  const [receiptToDelete, setReceiptToDelete] = useState<GasReceipt | null>(null);
  const [photoModalData, setPhotoModalData] = useState<{
    url: string;
    title: string;
    subtitle: string;
    isPdf?: boolean;
    fileName?: string;
    companyName?: string;
  } | null>(null);

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type?: 'success' | 'info' | 'error';
  } | null>(null);

  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [isMasterLoginModalOpen, setIsMasterLoginModalOpen] = useState<boolean>(false);
  const [isMasterSecurityModalOpen, setIsMasterSecurityModalOpen] = useState<boolean>(false);
  const [pendingTabAfterLogin, setPendingTabAfterLogin] = useState<ViewTab | null>(null);
  const [pendingAdminSectionAfterLogin, setPendingAdminSectionAfterLogin] =
    useState<AdminSection | null>(null);

  const showToast = useCallback(
    (text: string, type: 'success' | 'info' | 'error' = 'info') => {
      setToastMessage({ text, type });
      setTimeout(() => {
        setToastMessage(current => (current?.text === text ? null : current));
      }, 4500);
    },
    []
  );

  // Limpar chaves legadas locais que anteriormente duplicavam ou simulavam banco
  useEffect(() => {
    try {
      LEGACY_KEYS_TO_CLEAR.forEach(k => localStorage.removeItem(k));
      sessionStorage.removeItem('egsa_master_session_v1');
    } catch {
      // Ignorar
    }
  }, []);

  const loadAdminWorkspace = useCallback(async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const [receiptsList, configsMap] = await Promise.all([
        fetchReceiptsApi(),
        fetchCompanyConfigsApi()
      ]);
      setAllReceipts(sortReceiptsDesc(receiptsList));
      setCompanyOverrides(configsMap);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Restaurar sessão Master persistente (cookie HttpOnly) e carregar catálogos públicos do formulário
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [sessionRes, publicConfigs] = await Promise.all([
          fetchSessionApi(),
          fetchPublicCompanyConfigsApi().catch(() => ({}))
        ]);

        if (!active) return;
        setCompanyOverrides(publicConfigs);

        if (sessionRes.authenticated && sessionRes.user?.role === 'admin') {
          setSessionUser(sessionRes.user);
          try {
            await loadAdminWorkspace();
          } catch (err) {
            console.error('Erro ao carregar área administrativa:', err);
          }
        } else {
          setSessionUser(null);
          setAllReceipts([]);
        }
      } catch (error) {
        console.error('Erro ao inicializar sessão:', error);
        if (active) {
          setSessionUser(null);
          setAllReceipts([]);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [loadAdminWorkspace]);

  const isAuthenticated = sessionUser !== null;
  const isAdmin = sessionUser?.role === 'admin';
  const isMasterAuthenticated = isAdmin;

  const refreshReceipts = useCallback(async (): Promise<void> => {
    if (!isMasterAuthenticated) return;
    setIsSyncing(true);
    try {
      const receiptsList = await fetchReceiptsApi();
      setAllReceipts(sortReceiptsDesc(receiptsList));
    } finally {
      setIsSyncing(false);
    }
  }, [isMasterAuthenticated]);

  const currentMasterUser = useMemo<MasterUser | null>(() => {
    if (!sessionUser || sessionUser.role !== 'admin') return null;
    return {
      username: sessionUser.username,
      name: sessionUser.name || sessionUser.username,
      role: 'master'
    };
  }, [sessionUser]);

  const accessMode = useMemo<AccessMode>(
    () => (isAdmin ? 'master' : 'patio'),
    [isAdmin]
  );

  const applyReceiptSyncToProfile = useCallback(
    (profile: CompanyProfile): CompanyProfile => {
      if (allReceipts.length === 0) return profile;
      const reconciled = reconcileCatalogWithReceipts(profile, allReceipts, {
        onlyReplacePlaceholders: true
      });
      if (!reconciled.changed) return profile;

      const activeCount = reconciled.catalog.filter(g => g.active !== false).length;
      return {
        ...profile,
        gasCatalog: reconciled.catalog,
        suppliers: reconciled.suppliers,
        tagline: `${profile.isPrimary ? 'Perfil Principal · ' : ''}${activeCount} gases · ${reconciled.suppliers.length} fornecedor${reconciled.suppliers.length > 1 ? 'es' : ''}`
      };
    },
    [allReceipts]
  );

  const companies = useMemo<CompanyProfile[]>(() => {
    return COMPANY_LIST.map(base => {
      const merged = mergeCompanyProfile(base, companyOverrides[base.id]);
      return applyReceiptSyncToProfile(merged);
    });
  }, [companyOverrides, applyReceiptSyncToProfile]);

  const getDynamicCompanyProfile = useCallback(
    (companyId?: CompanyId | string | null): CompanyProfile => {
      const base = getCompanyProfile(companyId);
      const merged = mergeCompanyProfile(base, companyOverrides[base.id]);
      return applyReceiptSyncToProfile(merged);
    },
    [companyOverrides, applyReceiptSyncToProfile]
  );

  const hasCompanyOverride = useCallback(
    (companyId: CompanyId): boolean => Boolean(companyOverrides[companyId]),
    [companyOverrides]
  );

  const hasSelectedCompany = true;
  const selectedCompany = useMemo(
    () => getDynamicCompanyProfile(selectedCompanyId),
    [selectedCompanyId, getDynamicCompanyProfile]
  );

  const openMasterLoginModal = useCallback((target?: ViewTab | AdminSection) => {
    if (
      target === 'controle' ||
      target === 'dashboard' ||
      target === 'historico' ||
      target === 'onboarding'
    ) {
      setPendingAdminSectionAfterLogin(target);
      setPendingTabAfterLogin('admin');
    } else if (target === 'admin') {
      setPendingAdminSectionAfterLogin('dashboard');
      setPendingTabAfterLogin('admin');
    } else {
      setPendingAdminSectionAfterLogin('dashboard');
      setPendingTabAfterLogin('admin');
    }
    setIsMasterLoginModalOpen(true);
  }, []);

  const closeMasterLoginModal = useCallback(() => {
    setIsMasterLoginModalOpen(false);
    setPendingTabAfterLogin(null);
    setPendingAdminSectionAfterLogin(null);
  }, []);

  const setActiveTab = useCallback(
    (tab: ViewTab) => {
      if (tab === 'formulario') {
        setActiveTabState('formulario');
        return;
      }

      if (!isMasterAuthenticated) {
        openMasterLoginModal(tab);
        return;
      }

      if (tab === 'dashboard') {
        setAdminSection('dashboard');
        setActiveTabState('admin');
      } else if (tab === 'historico') {
        setAdminSection('historico');
        setActiveTabState('admin');
      } else if (tab === 'onboarding') {
        setAdminSection('onboarding');
        setActiveTabState('admin');
      } else {
        setActiveTabState('admin');
      }
    },
    [isMasterAuthenticated, openMasterLoginModal]
  );

  const selectCompany = (companyId: CompanyId) => {
    if (!isValidCompanyId(companyId)) return;
    setSelectedCompanyId(companyId);
    setFilters(createInitialFilters(companyId));
    setSelectedReceiptForDetail(null);
    setSelectedReceiptForEdit(null);
    setReceiptToDelete(null);
    setPhotoModalData(null);
    try {
      localStorage.setItem(COMPANY_STORAGE_KEY, companyId);
    } catch {
      // Ignorar
    }
  };

  const selectPatioMode = () => {
    setActiveTabState('formulario');
  };

  const selectWelcomeMode = () => {
    setActiveTabState('formulario');
  };

  const goToAdminSection = useCallback(
    (section: AdminSection) => {
      if (isMasterAuthenticated) {
        setAdminSection(section);
        setActiveTabState('admin');
      } else {
        openMasterLoginModal(section);
      }
    },
    [isMasterAuthenticated, openMasterLoginModal]
  );

  const loginMaster = async (username: string, password: string): Promise<SessionUser> => {
    const user = await loginMasterApi(username, password);
    setSessionUser(user);
    await loadAdminWorkspace();

    if (pendingAdminSectionAfterLogin) {
      setAdminSection(pendingAdminSectionAfterLogin);
    }
    setActiveTabState('admin');

    showToast(`Sessão Master iniciada (${user.name || user.username}).`, 'success');
    return user;
  };

  const logoutMaster = async (): Promise<void> => {
    try {
      await logoutMasterApi();
    } finally {
      setSessionUser(null);
      setAllReceipts([]);
      setSelectedReceiptForDetail(null);
      setSelectedReceiptForEdit(null);
      setReceiptToDelete(null);
      setIsMasterSecurityModalOpen(false);
      setActiveTabState('formulario');
      try {
        const publicConfigs = await fetchPublicCompanyConfigsApi();
        setCompanyOverrides(publicConfigs);
      } catch {
        setCompanyOverrides({});
      }
      showToast('Sessão Master encerrada com segurança.', 'info');
    }
  };

  const changeMasterPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<void> => {
    const updatedUser = await changeMasterPasswordApi(currentPassword, newPassword);
    setSessionUser(updatedUser);
    showToast('Senha Master atualizada com sucesso!', 'success');
  };

  const saveCompanyConfig = async (
    companyId: CompanyId,
    config: CompanyConfigOverride
  ): Promise<void> => {
    setIsSyncing(true);
    try {
      const saved = await saveCompanyConfigApi(companyId, config);
      setCompanyOverrides(prev => ({
        ...prev,
        [companyId]: saved
      }));
      showToast(
        `Configurações da unidade ${COMPANY_PROFILES[companyId].shortName} confirmadas no banco de dados.`,
        'success'
      );
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Erro ao salvar configurações da unidade no banco de dados.';
      showToast(msg, 'error');
      throw error;
    } finally {
      setIsSyncing(false);
    }
  };

  const resetCompanyConfig = async (companyId: CompanyId): Promise<void> => {
    setIsSyncing(true);
    try {
      await deleteCompanyConfigApi(companyId);
      setCompanyOverrides(prev => {
        const next = { ...prev };
        delete next[companyId];
        return next;
      });
      showToast(
        `Padrões originais da unidade ${COMPANY_PROFILES[companyId].shortName} restaurados no banco de dados.`,
        'info'
      );
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Erro ao restaurar padrões da unidade no banco de dados.';
      showToast(msg, 'error');
      throw error;
    } finally {
      setIsSyncing(false);
    }
  };

  const receipts = useMemo(() => {
    const activeIds = filters.companyIds;
    if (!activeIds || activeIds.length === 0) return [];
    return allReceipts.filter(r => activeIds.includes(r.companyId || 'EGSA'));
  }, [allReceipts, filters.companyIds]);

  const addReceipt = async (receiptData: AddReceiptInput): Promise<string> => {
    const companyId: CompanyId = receiptData.companyId || selectedCompanyId || 'EGSA';
    setIsSyncing(true);
    try {
      const created = await createPublicReceiptApi({
        ...receiptData,
        companyId
      });

      if (isMasterAuthenticated) {
        setAllReceipts(prev =>
          sortReceiptsDesc([created, ...prev.filter(r => r.id !== created.id)])
        );
      }

      showToast('Recebimento gravado e confirmado no banco de dados.', 'success');
      return created.id;
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Falha ao confirmar gravação do recebimento no banco de dados.';
      showToast(msg, 'error');
      throw error;
    } finally {
      setIsSyncing(false);
    }
  };

  const updateReceipt = async (id: string, updatedData: Partial<GasReceipt>): Promise<void> => {
    setIsSyncing(true);
    try {
      const updated = await updateReceiptApi(id, updatedData);
      setAllReceipts(prev =>
        sortReceiptsDesc(prev.map(r => (r.id === id ? updated : r)))
      );

      if (selectedReceiptForDetail && selectedReceiptForDetail.id === id) {
        setSelectedReceiptForDetail(updated);
      }

      showToast('Alteração confirmada e salva no banco de dados.', 'success');
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Falha ao salvar alteração no banco de dados.';
      showToast(msg, 'error');
      throw error;
    } finally {
      setIsSyncing(false);
    }
  };

  const deleteReceipt = async (id: string): Promise<void> => {
    setIsSyncing(true);
    try {
      await deleteReceiptApi(id);
      setAllReceipts(prev => prev.filter(r => r.id !== id));

      if (selectedReceiptForDetail && selectedReceiptForDetail.id === id) {
        setSelectedReceiptForDetail(null);
      }
      if (selectedReceiptForEdit && selectedReceiptForEdit.id === id) {
        setSelectedReceiptForEdit(null);
      }
      if (receiptToDelete && receiptToDelete.id === id) {
        setReceiptToDelete(null);
      }

      showToast('Registro excluído permanentemente do banco de dados.', 'info');
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Falha ao excluir registro no banco de dados.';
      showToast(msg, 'error');
      throw error;
    } finally {
      setIsSyncing(false);
    }
  };

  const resetFilters = () => {
    setFilters(createInitialFilters(selectedCompanyId));
  };

  const filteredReceipts = useMemo(() => {
    return receipts.filter(r => {
      const lineItems = getReceiptItems(r);

      if (filters.search) {
        const query = filters.search.toLowerCase();
        const itemsText = lineItems
          .map(it => `${it.gasCode} ${it.gasName} ${it.gasFullName} ${it.supplier}`)
          .join(' ');
        const fullSearchString =
          `${r.invoiceNumber} ${r.gasFullName} ${r.supplier} ${r.sector} ${r.responsiblePerson} ${r.observations || ''} ${itemsText}`.toLowerCase();
        if (!fullSearchString.includes(query)) return false;
      }

      if (!matchesPeriod(r.date, filters.period)) return false;

      if (filters.supplier) {
        const matchesSupplier =
          r.supplier === filters.supplier || lineItems.some(it => it.supplier === filters.supplier);
        if (!matchesSupplier) return false;
      }

      if (filters.sector && r.sector !== filters.sector) return false;

      if (filters.gasType) {
        const gasTerm = filters.gasType.toLowerCase();
        const matchesGas =
          `${r.gasCode} ${r.gasName} ${r.gasFullName}`.toLowerCase().includes(gasTerm) ||
          lineItems.some(it =>
            `${it.gasCode} ${it.gasName} ${it.gasFullName}`.toLowerCase().includes(gasTerm)
          );
        if (!matchesGas) return false;
      }

      if (filters.quantityCheck && r.quantityCheck !== filters.quantityCheck) return false;

      if (filters.overallStatus && r.overallStatus !== filters.overallStatus) return false;

      return true;
    });
  }, [receipts, filters]);

  return (
    <GasReceiptContext.Provider
      value={{
        companies,
        selectedCompanyId,
        hasSelectedCompany,
        selectedCompany,
        getDynamicCompanyProfile,
        hasCompanyOverride,
        selectCompany,
        saveCompanyConfig,
        resetCompanyConfig,
        allReceipts,
        receipts,
        filteredReceipts,
        refreshReceipts,
        activeTab: activeTabState,
        setActiveTab,
        adminSection,
        setAdminSection,
        goToAdminSection,
        filters,
        setFilters,
        resetFilters,
        addReceipt,
        updateReceipt,
        deleteReceipt,
        selectedReceiptForDetail,
        setSelectedReceiptForDetail,
        selectedReceiptForEdit,
        setSelectedReceiptForEdit,
        receiptToDelete,
        setReceiptToDelete,
        photoModalData,
        setPhotoModalData,
        isSyncing,
        toastMessage,
        showToast,
        authLoading,
        sessionUser,
        isAuthenticated,
        isAdmin,
        currentMasterUser,
        isMasterAuthenticated,
        loginMaster,
        logoutMaster,
        changeMasterPassword,
        isMasterLoginModalOpen,
        openMasterLoginModal,
        closeMasterLoginModal,
        isMasterSecurityModalOpen,
        openMasterSecurityModal: () => setIsMasterSecurityModalOpen(true),
        closeMasterSecurityModal: () => setIsMasterSecurityModalOpen(false),
        pendingTabAfterLogin,
        pendingAdminSectionAfterLogin,
        accessMode,
        selectPatioMode,
        selectWelcomeMode
      }}
    >
      {children}
    </GasReceiptContext.Provider>
  );
};

export const useGasReceipts = () => {
  const context = useContext(GasReceiptContext);
  if (!context) {
    throw new Error('useGasReceipts deve ser utilizado dentro de um GasReceiptProvider');
  }
  return context;
};
