import React, { useState } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { ViewTab } from '../types';
import { exportReceiptsToExcel } from '../utils/exportExcel';
import { exportReceiptsToPdf } from '../utils/exportPdf';
import { resolveCompanyScopeProfile } from '../utils/filterReceipts';
import {
  ClipboardList,
  LayoutDashboard,
  FileSpreadsheet,
  FileDown,
  UserCheck,
  LogOut,
  Menu,
  X,
  Lock,
  KeyRound,
  ShieldCheck
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    companies,
    selectedCompany,
    activeTab,
    setActiveTab,
    goToAdminSection,
    filters,
    filteredReceipts,
    showToast,
    isMasterAuthenticated,
    sessionUser,
    logoutMaster,
    openMasterLoginModal,
    openMasterSecurityModal
  } = useGasReceipts();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleTabClick = (tabId: ViewTab) => {
    setIsMobileMenuOpen(false);

    if (tabId === 'formulario') {
      setActiveTab('formulario');
      return;
    }

    goToAdminSection('dashboard');
  };

  const handleExportExcel = () => {
    if (!isMasterAuthenticated) {
      showToast('A exportação é restrita ao administrador Master.', 'info');
      openMasterLoginModal('historico');
      return;
    }
    if (filteredReceipts.length === 0) {
      showToast('Não há registros para exportar com os filtros atuais.', 'info');
      return;
    }
    try {
      const exportProfile = resolveCompanyScopeProfile(companies, filters.companyIds, selectedCompany);
      exportReceiptsToExcel(filteredReceipts, exportProfile);
      showToast('Planilha Excel (.xlsx) gerada com sucesso!', 'success');
    } catch {
      showToast('Erro ao exportar planilha Excel.', 'error');
    }
  };

  const handleExportPdf = () => {
    if (!isMasterAuthenticated) {
      showToast('A emissão de relatório PDF é restrita ao administrador Master.', 'info');
      openMasterLoginModal('dashboard');
      return;
    }
    try {
      const exportProfile = resolveCompanyScopeProfile(companies, filters.companyIds, selectedCompany);
      exportReceiptsToPdf(filteredReceipts, exportProfile);
      showToast('Relatório em PDF gerado com sucesso!', 'success');
    } catch {
      showToast('Erro ao gerar relatório PDF.', 'error');
    }
  };

  const navItems: { id: ViewTab; label: string; icon: React.ReactNode; requiresAuth?: boolean }[] = [
    {
      id: 'formulario',
      label: 'Formulário',
      icon: <ClipboardList className="w-4 h-4 shrink-0" />
    },
    {
      id: 'admin',
      label: 'Painel Administrativo',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      requiresAuth: true
    }
  ];

  const userNameDisplay = sessionUser?.name || sessionUser?.username || 'Master';
  const isFormView = activeTab === 'formulario';

  return (
    <header className="bg-[#17365D] text-white border-b border-[#0D213A] shadow-md sticky top-0 z-40">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 sm:gap-3 h-14 sm:h-16">
          {/* Esquerda: Logotipo EGSA com Retorno Rápido ao Formulário */}
          <button
            type="button"
            onClick={() => setActiveTab('formulario')}
            className="flex items-center gap-3 shrink-0 cursor-pointer group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg"
            title="Voltar ao Formulário de Recebimento"
          >
            <img
              src="/assets/aistudio/logo_6bc9fbd0.png"
              alt="EGSA Logo"
              className="h-8 sm:h-9 w-auto object-contain transition-transform group-hover:scale-105"
            />
            <div className="hidden lg:block border-l border-white/20 pl-3">
              <span className="text-xs font-semibold text-slate-200 block leading-tight whitespace-nowrap">
                Controle de Recebimento de Gases
              </span>
            </div>
          </button>

          {/* Centro: Navegação Desktop */}
          <nav className="hidden md:flex items-center gap-1.5 bg-[#0D213A]/60 p-1.5 rounded-xl border border-white/10">
            {navItems.map(item => {
              const isActive =
                item.id === 'admin'
                  ? activeTab === 'admin' ||
                    activeTab === 'dashboard' ||
                    activeTab === 'historico' ||
                    activeTab === 'onboarding'
                  : activeTab === item.id;
              const isLocked = item.requiresAuth && !isMasterAuthenticated;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#17365D] shadow-sm font-bold'
                      : 'text-slate-200 hover:text-white hover:bg-white/10'
                  }`}
                  title={isLocked ? `${item.label} (Requer login Master)` : item.label}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {isLocked && <Lock className="w-3 h-3 text-sky-300/80 shrink-0 ml-0.5" />}
                </button>
              );
            })}
          </nav>

          {/* Direita: Exportação rápida, Sessão Master e Menu Mobile (sem seletor de unidade repetitivo) */}
          <div className={`flex items-center gap-2 shrink-0 ${isFormView && !isMasterAuthenticated ? 'md:hidden' : ''}`}>
            {!isFormView && isMasterAuthenticated && (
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

            {isMasterAuthenticated && (
              <div className="flex items-center gap-1.5 pl-1 border-l border-white/10">
                <button
                  type="button"
                  onClick={openMasterSecurityModal}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-950/70 hover:bg-sky-900 border border-sky-400/40 text-sky-200 transition-colors cursor-pointer"
                  title="Alterar senha e gerenciar usuários"
                >
                  <UserCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="text-xs font-semibold truncate max-w-[110px]">
                    {userNameDisplay}
                  </span>
                  <KeyRound className="w-3 h-3 text-sky-300/80 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={logoutMaster}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:text-white bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 rounded-lg transition-colors cursor-pointer"
                  title="Encerrar sessão Master"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sair</span>
                </button>
              </div>
            )}

            {!isFormView && !isMasterAuthenticated && (
              <button
                type="button"
                onClick={() => openMasterLoginModal('admin')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap"
                title="Acesso Master"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
                <span>Acesso Master</span>
              </button>
            )}

            {/* Botão do Menu Hambúrguer (Mobile) */}
            <button
              type="button"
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

      {/* Drawer do Menu Hambúrguer (Mobile) */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out border-t border-white/10 ${
          isMobileMenuOpen ? 'max-h-[420px] opacity-100 py-3' : 'max-h-0 opacity-0 py-0'
        } bg-[#0D213A] px-4 space-y-3`}
      >
        <div className="flex flex-col gap-1.5">
          {navItems.map(item => {
            const isActive =
              item.id === 'admin'
                ? activeTab === 'admin' ||
                  activeTab === 'dashboard' ||
                  activeTab === 'historico' ||
                  activeTab === 'onboarding'
                : activeTab === item.id;
            const isLocked = item.requiresAuth && !isMasterAuthenticated;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`flex items-center justify-between px-4 py-2.5 text-xs font-semibold rounded-xl transition-all w-full text-left cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#17365D] font-bold shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </div>
                {isLocked && (
                  <span className="text-[10px] font-bold text-sky-300 flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>Master</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
          {isMasterAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  openMasterSecurityModal();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-sky-200 bg-white/10 border border-white/20 rounded-lg cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Senha & Usuários</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await logoutMaster();
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-rose-200 bg-rose-950/60 border border-rose-500/30 rounded-lg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sair</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                openMasterLoginModal('admin');
              }}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-white/10 border border-white/20 rounded-lg cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
              <span>Entrar no Painel Master</span>
            </button>
          )}
        </div>

        {isMasterAuthenticated && (
          <div className="pt-1 flex items-center justify-between gap-2">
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
