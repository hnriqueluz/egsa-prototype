import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { GasReceipt, FilterState, ViewTab, MasterUser, AccessMode } from '../types';
import { INITIAL_RECEIPTS_DATA } from '../data/constants';
import { MASTER_ACCOUNTS } from '../data/masterUsers';
import { ReceiptsRepository, firestoreReceiptsRepository } from '../data/receiptsRepository';

interface GasReceiptContextType {
  receipts: GasReceipt[];
  filteredReceipts: GasReceipt[];
  activeTab: ViewTab;
  setActiveTab: (tab: ViewTab) => void;
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;
  addReceipt: (receiptData: Omit<GasReceipt, 'id' | 'createdAt'>) => Promise<string>;
  updateReceipt: (id: string, updatedData: Partial<GasReceipt>) => Promise<void>;
  deleteReceipt: (id: string) => Promise<void>;
  selectedReceiptForDetail: GasReceipt | null;
  setSelectedReceiptForDetail: (receipt: GasReceipt | null) => void;
  selectedReceiptForEdit: GasReceipt | null;
  setSelectedReceiptForEdit: (receipt: GasReceipt | null) => void;
  receiptToDelete: GasReceipt | null;
  setReceiptToDelete: (receipt: GasReceipt | null) => void;
  photoModalData: { url: string; title: string; subtitle: string; isPdf?: boolean; fileName?: string } | null;
  setPhotoModalData: (data: { url: string; title: string; subtitle: string; isPdf?: boolean; fileName?: string } | null) => void;
  isSyncing: boolean;
  firebaseConnected: boolean;
  toastMessage: { text: string; type?: 'success' | 'info' | 'error' } | null;
  showToast: (text: string, type?: 'success' | 'info' | 'error') => void;
  currentMasterUser: MasterUser | null;
  isMasterAuthenticated: boolean;
  loginMaster: (username: string, password: string, remember?: boolean) => boolean;
  logoutMaster: () => void;
  isMasterLoginModalOpen: boolean;
  openMasterLoginModal: (targetTab?: ViewTab) => void;
  closeMasterLoginModal: () => void;
  pendingTabAfterLogin: ViewTab | null;
  accessMode: AccessMode;
  selectPatioMode: () => void;
  selectWelcomeMode: () => void;
}

const initialFilters: FilterState = {
  search: '',
  startDate: '',
  endDate: '',
  supplier: '',
  sector: '',
  gasType: '',
  quantityCheck: '',
  overallStatus: ''
};

const GasReceiptContext = createContext<GasReceiptContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'egsa_gas_receipts_v3';

export const GasReceiptProvider: React.FC<{
  children: ReactNode;
  repository?: ReceiptsRepository;
}> = ({ children, repository = firestoreReceiptsRepository }) => {
  // Inicializar com cache local ou registros padrão
  const [receipts, setReceipts] = useState<GasReceipt[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const filtered = parsed.filter(item => item.id !== 'q5vJBQCKC4Tr40xDziCc' && !item.id.startsWith('egsa-rec-'));
          if (filtered.length > 0) {
            return filtered;
          }
        }
      }
    } catch {
      // Ignorar erro de parse
    }
    return INITIAL_RECEIPTS_DATA;
  });

  const [activeTab, setActiveTab] = useState<ViewTab>('formulario');
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [selectedReceiptForDetail, setSelectedReceiptForDetail] = useState<GasReceipt | null>(null);
  const [selectedReceiptForEdit, setSelectedReceiptForEdit] = useState<GasReceipt | null>(null);
  const [receiptToDelete, setReceiptToDelete] = useState<GasReceipt | null>(null);
  const [photoModalData, setPhotoModalData] = useState<{ url: string; title: string; subtitle: string; isPdf?: boolean; fileName?: string } | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [firebaseConnected, setFirebaseConnected] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<{ text: string; type?: 'success' | 'info' | 'error' } | null>(null);

  // Autenticação client-side de usuário master
  const MASTER_STORAGE_KEY = 'egsa_master_session_v1';
  const [currentMasterUser, setCurrentMasterUser] = useState<MasterUser | null>(() => {
    try {
      const saved = localStorage.getItem(MASTER_STORAGE_KEY) || sessionStorage.getItem(MASTER_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Ignorar erro
    }
    return null;
  });

  const [isMasterLoginModalOpen, setIsMasterLoginModalOpen] = useState<boolean>(false);
  const [pendingTabAfterLogin, setPendingTabAfterLogin] = useState<ViewTab | null>(null);

  const isMasterAuthenticated = useMemo(() => currentMasterUser !== null, [currentMasterUser]);

  const MODE_STORAGE_KEY = 'egsa_access_mode_v1';
  const [accessModeState, setAccessModeState] = useState<AccessMode>(() => {
    try {
      const saved = localStorage.getItem(MODE_STORAGE_KEY) as AccessMode;
      if (saved === 'patio' || saved === 'master' || saved === 'welcome') {
        return saved;
      }
    } catch {
      // Ignorar erro
    }
    return 'welcome';
  });

  const accessMode = useMemo<AccessMode>(() => {
    if (currentMasterUser) return 'master';
    return accessModeState;
  }, [currentMasterUser, accessModeState]);

  const selectPatioMode = () => {
    setAccessModeState('patio');
    setActiveTab('formulario');
    try {
      localStorage.setItem(MODE_STORAGE_KEY, 'patio');
    } catch {
      // Ignorar
    }
  };

  const selectWelcomeMode = () => {
    setAccessModeState('welcome');
    try {
      localStorage.setItem(MODE_STORAGE_KEY, 'welcome');
    } catch {
      // Ignorar
    }
  };

  const openMasterLoginModal = (targetTab?: ViewTab) => {
    if (targetTab) {
      setPendingTabAfterLogin(targetTab);
    }
    setIsMasterLoginModalOpen(true);
  };

  const closeMasterLoginModal = () => {
    setIsMasterLoginModalOpen(false);
    setPendingTabAfterLogin(null);
  };

  const loginMaster = (username: string, password: string, remember: boolean = true): boolean => {
    const match = MASTER_ACCOUNTS.find(
      acc => acc.username.toLowerCase() === username.trim().toLowerCase() && acc.password === password.trim()
    );

    if (match) {
      const userObj: MasterUser = {
        username: match.username,
        name: match.name,
        role: 'master'
      };
      setCurrentMasterUser(userObj);
      setAccessModeState('master');
      try {
        localStorage.setItem(MODE_STORAGE_KEY, 'master');
        if (remember) {
          localStorage.setItem(MASTER_STORAGE_KEY, JSON.stringify(userObj));
        } else {
          sessionStorage.setItem(MASTER_STORAGE_KEY, JSON.stringify(userObj));
        }
      } catch {
        // Ignorar
      }
      return true;
    }
    return false;
  };

  const logoutMaster = () => {
    setCurrentMasterUser(null);
    setAccessModeState('welcome');
    try {
      localStorage.removeItem(MASTER_STORAGE_KEY);
      sessionStorage.removeItem(MASTER_STORAGE_KEY);
      localStorage.setItem(MODE_STORAGE_KEY, 'welcome');
    } catch {
      // Ignorar
    }
    setActiveTab('formulario');
    showToast('Sessão Master encerrada com sucesso.', 'info');
  };

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'info') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(current => (current?.text === text ? null : current));
    }, 4500);
  };

  // Sincronização em tempo real com o repositório de dados
  useEffect(() => {
    repository.checkConnection?.().then(connected => {
      setFirebaseConnected(connected);
    });

    try {
      const unsubscribe = repository.subscribe(
        (remoteList) => {
          if (remoteList.length > 0) {
            setReceipts(remoteList);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(remoteList));
            } catch {
              // Cota do localStorage
            }
          }
          setFirebaseConnected(true);
        },
        (error) => {
          console.warn('Firestore onSnapshot aviso:', error.message);
          setFirebaseConnected(false);
        }
      );

      return () => unsubscribe();
    } catch (e) {
      console.warn('Erro ao configurar listener do Firestore:', e);
    }
  }, [repository]);

  // Salvar no localStorage sempre que o estado mudar
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(receipts));
    } catch {
      // Ignorar cota excedida
    }
  }, [receipts]);

  // Função para adicionar novo recebimento
  const addReceipt = async (receiptData: Omit<GasReceipt, 'id' | 'createdAt'>): Promise<string> => {
    setIsSyncing(true);
    const tempId = `rec-${Date.now()}`;
    const createdAt = new Date().toISOString();

    const newReceipt: GasReceipt = {
      ...receiptData,
      id: tempId,
      createdAt
    };

    // Atualização otimista imediata no estado local
    setReceipts(prev => [newReceipt, ...prev]);

    try {
      const uploadedPhotoUrl = newReceipt.photoDataUrl
        ? await repository.uploadPhoto(newReceipt.photoDataUrl)
        : '';

      const createdId = await repository.create({
        ...receiptData,
        photoDataUrl: uploadedPhotoUrl,
        createdAt
      });

      // Atualizar o ID real retornado pelo repositório
      setReceipts(prev => prev.map(r => r.id === tempId ? { ...r, id: createdId, photoDataUrl: uploadedPhotoUrl } : r));
      setIsSyncing(false);
      showToast('Recebimento salvo automaticamente no banco de dados.', 'success');
      return createdId;
    } catch (error) {
      console.warn('Persistência no Firestore em modo offline:', error);
      setIsSyncing(false);
      showToast('Recebimento salvo localmente (modo offline).', 'info');
      return tempId;
    }
  };

  // Função para atualizar recebimento existente (Master)
  const updateReceipt = async (id: string, updatedData: Partial<GasReceipt>): Promise<void> => {
    setIsSyncing(true);

    // Atualização otimista no estado local
    setReceipts(prev => prev.map(r => {
      if (r.id === id) {
        return { ...r, ...updatedData };
      }
      return r;
    }));

    // Se o modal de detalhes estiver aberto com esse recebimento, atualizar também
    if (selectedReceiptForDetail && selectedReceiptForDetail.id === id) {
      setSelectedReceiptForDetail(prev => prev ? { ...prev, ...updatedData } : null);
    }

    try {
      const dataToUpdate: Partial<GasReceipt> = { ...updatedData };
      if (dataToUpdate.photoDataUrl) {
        dataToUpdate.photoDataUrl = await repository.uploadPhoto(dataToUpdate.photoDataUrl);
      }

      await repository.update(id, dataToUpdate);
      setIsSyncing(false);
      showToast('Registro atualizado com sucesso no banco de dados.', 'success');
    } catch (e) {
      console.warn('Erro ao atualizar documento no Firestore:', e);
      setIsSyncing(false);
      showToast('Registro atualizado localmente.', 'info');
    }
  };

  // Excluir recebimento (Master)
  const deleteReceipt = async (id: string): Promise<void> => {
    setIsSyncing(true);
    setReceipts(prev => prev.filter(r => r.id !== id));
    if (selectedReceiptForDetail && selectedReceiptForDetail.id === id) {
      setSelectedReceiptForDetail(null);
    }
    if (selectedReceiptForEdit && selectedReceiptForEdit.id === id) {
      setSelectedReceiptForEdit(null);
    }
    try {
      await repository.remove(id);
      setIsSyncing(false);
      showToast('Registro excluído com sucesso do banco de dados.', 'info');
    } catch (e) {
      console.warn('Erro ao deletar documento no Firestore:', e);
      setIsSyncing(false);
      showToast('Registro excluído localmente.', 'info');
    }
  };

  const resetFilters = () => {
    setFilters(initialFilters);
  };

  // Filtragem reativa em tempo real
  const filteredReceipts = useMemo(() => {
    return receipts.filter(r => {
      // Busca rápida
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const fullSearchString = `${r.invoiceNumber} ${r.gasFullName} ${r.supplier} ${r.sector} ${r.responsiblePerson} ${r.observations || ''}`.toLowerCase();
        if (!fullSearchString.includes(query)) return false;
      }

      // Intervalo de Datas
      if (filters.startDate && r.date < filters.startDate) return false;
      if (filters.endDate && r.date > filters.endDate) return false;

      // Fornecedor
      if (filters.supplier && r.supplier !== filters.supplier) return false;

      // Setor
      if (filters.sector && r.sector !== filters.sector) return false;

      // Tipo de Gás / Código
      if (filters.gasType) {
        const gasTerm = filters.gasType.toLowerCase();
        const rGas = `${r.gasCode} ${r.gasName} ${r.gasFullName}`.toLowerCase();
        if (!rGas.includes(gasTerm)) return false;
      }

      // Status de Conferência
      if (filters.quantityCheck && r.quantityCheck !== filters.quantityCheck) return false;

      // Status Geral
      if (filters.overallStatus && r.overallStatus !== filters.overallStatus) return false;

      return true;
    });
  }, [receipts, filters]);

  return (
    <GasReceiptContext.Provider
      value={{
        receipts,
        filteredReceipts,
        activeTab,
        setActiveTab,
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
        firebaseConnected,
        toastMessage,
        showToast,
        currentMasterUser,
        isMasterAuthenticated,
        loginMaster,
        logoutMaster,
        isMasterLoginModalOpen,
        openMasterLoginModal,
        closeMasterLoginModal,
        pendingTabAfterLogin,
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
