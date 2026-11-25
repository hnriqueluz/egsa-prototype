import React, { useState } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { ViewTab } from '../types';
import { exportReceiptsToExcel } from '../utils/exportExcel';
import { exportReceiptsToPdf } from '../utils/exportPdf';
import { 
  ClipboardList, 
  BarChart3, 
  Table2, 
  FileSpreadsheet, 
  FileDown, 
  UserCheck, 
  LogOut, 
  Wifi, 
  WifiOff,
  Menu,
  X,
  User
} from 'lucide-react';

export const Header: React.FC = () => {
  const { 
    activeTab, 
    setActiveTab, 
    filteredReceipts, 
    firebaseConnected, 
    showToast,
    isMasterAuthenticated,
    currentMasterUser,
    logoutMaster,
    openMasterLoginModal,
    selectWelcomeMode
  } = useGasReceipts();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleTabClick = (tabId: ViewTab) => {
    setIsMobileMenuOpen(false);
    if (tabId === 'formulario') {
      setActiveTab('formulario');
      return;
    }

    if (isMasterAuthenticated) {
      setActiveTab(tabId);
    } else {
      openMasterLoginModal(tabId);
    }
  };

  const handleExportExcel = () => {
    if (!isMasterAuthenticated) {
      showToast('A exportação é restrita a usuários autenticados.', 'info');
      openMasterLoginModal('historico');
      return;
    }
    try {
      exportReceiptsToExcel(filteredReceipts);
      showToast('Planilha Excel (.xlsx) gerada com sucesso!', 'success');
    } catch {
      showToast('Erro ao exportar planilha Excel.', 'error');
    }
  };

  const handleExportPdf = () => {
    if (!isMasterAuthenticated) {
      showToast('A emissão de relatório PDF é restrita a usuários autenticados.', 'info');
      openMasterLoginModal('dashboard');
      return;
    }
    try {
      exportReceiptsToPdf(filteredReceipts);
      showToast('Relatório em PDF gerado com sucesso!', 'info');
    } catch {
      showToast('Erro ao gerar relatório PDF.', 'error');
    }
  };

  const navItems: { id: ViewTab; label: string; icon: React.ReactNode; requiresMaster?: boolean }[] = [
    { 
      id: 'formulario', 
      label: 'Formulário', 
      icon: <ClipboardList className="w-4 h-4" /> 
    },
    { 
      id: 'dashboard', 
      label: 'Dashboard', 
      icon: <BarChart3 className="w-4 h-4" />,
      requiresMaster: true
    },
    { 
      id: 'historico', 
      label: 'Tabela', 
      icon: <Table2 className="w-4 h-4" />,
      requiresMaster: true
    }
  ];

  // Nome do usuário autenticado ou fallback
  const userNameDisplay = currentMasterUser?.name || currentMasterUser?.username || 'Usuário';

  return (
    <header className="bg-[#17365D] text-white border-b border-[#0D213A] shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          
          {/* Esquerda: Logotipo EGSA com Fundo Transparente */}
          <div 
            onClick={selectWelcomeMode}
            className="flex items-center gap-3 shrink-0 cursor-pointer group"
            title="Ir para tela inicial"
          >
            <img 
              src="/assets/aistudio/logo_6bc9fbd0.png" 
              alt="EGSA Logo" 
              className="h-8 sm:h-10 w-auto object-contain transition-transform group-hover:scale-105" 
            />
            <div className="hidden sm:block border-l border-white/20 pl-3">
              <span className="text-xs font-semibold text-slate-200 block leading-tight">
                Controle de Recebimento de Gases
              </span>
            </div>
          </div>

          {/* Centro: Navegação Desktop */}
          <nav className="hidden md:flex items-center gap-1.5 bg-[#0D213A]/60 p-1.5 rounded-xl border border-white/10">
            {navItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#17365D] shadow-sm font-bold'
                      : 'text-slate-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Direita: Ações, Status e Perfil de Usuário Autenticado */}
          <div className="flex items-center gap-2 shrink-0">
            
            {/* Status de Sincronização */}
            <div 
              className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium ${
                firebaseConnected 
                  ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30' 
                  : 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
              }`}
              title={firebaseConnected ? 'Sincronizado' : 'Modo offline'}
            >
              {firebaseConnected ? <Wifi className="w-3.5 h-3.5 text-emerald-400" /> : <WifiOff className="w-3.5 h-3.5 text-amber-400" />}
              <span className="tabular-nums">{firebaseConnected ? 'Sincronizado' : 'Local'}</span>
            </div>

            {/* Ações de Exportação em Desktop */}
            {isMasterAuthenticated && (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  onClick={handleExportExcel}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#107C41] hover:bg-[#0B5A2F] text-white rounded-lg shadow-sm transition-all cursor-pointer"
                  title="Exportar Excel"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Excel</span>
                </button>

                <button
                  onClick={handleExportPdf}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg shadow-sm transition-all cursor-pointer"
                  title="Gerar PDF"
                >
                  <FileDown className="w-3.5 h-3.5 text-rose-300" />
                  <span>PDF</span>
                </button>
              </div>
            )}

            {/* Identificação do Usuário ou Botão de Login */}
            {isMasterAuthenticated ? (
              <div className="flex items-center gap-2 pl-1 border-l border-white/10">
                <div 
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-950/70 border border-sky-400/40 text-sky-200"
                  title={`Usuário Autenticado: ${userNameDisplay}`}
                >
                  <UserCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="text-xs font-semibold truncate max-w-[120px]">
                    {userNameDisplay}
                  </span>
                </div>

                <button
                  onClick={logoutMaster}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:text-white bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 rounded-lg transition-colors cursor-pointer"
                  title="Sair"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sair</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => openMasterLoginModal('dashboard')}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#17365D] bg-sky-300 hover:bg-sky-200 rounded-lg shadow-sm transition-all cursor-pointer whitespace-nowrap"
                title="Fazer Login"
              >
                <User className="w-3.5 h-3.5 text-[#17365D]" />
                <span>Login</span>
              </button>
            )}

            {/* Botão do Menu Hambúrguer (Mobile & Tablet) */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Abrir Menu de Navegação"
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 transition-transform rotate-90 duration-300" />
              ) : (
                <Menu className="w-5 h-5 transition-transform duration-300" />
              )}
            </button>

          </div>
        </div>
      </div>

      {/* Drawer do Menu Hambúrguer (Mobile/Tablet) com Animação Suave */}
      <div 
        className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out border-t border-white/10 ${
          isMobileMenuOpen ? 'max-h-64 opacity-100 py-3' : 'max-h-0 opacity-0 py-0'
        } bg-[#0D213A] px-4 space-y-2`}
      >
        <div className="flex flex-col gap-1.5">
          {navItems.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`flex items-center gap-3 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all w-full text-left cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#17365D] font-bold shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {isMasterAuthenticated && (
          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
            <button
              onClick={() => {
                handleExportExcel();
                setIsMobileMenuOpen(false);
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold bg-[#107C41] text-white rounded-lg cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Exportar Excel</span>
            </button>
            <button
              onClick={() => {
                handleExportPdf();
                setIsMobileMenuOpen(false);
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold bg-white/10 text-white rounded-lg cursor-pointer border border-white/20"
            >
              <FileDown className="w-3.5 h-3.5 text-rose-300" />
              <span>Relatório PDF</span>
            </button>
          </div>
        )}
      </div>

    </header>
  );
};
