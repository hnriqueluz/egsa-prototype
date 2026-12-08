import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGasReceipts } from '../context/GasReceiptContext';
import { AdminSection } from '../types';
import { DashboardGerencial } from './DashboardGerencial';
import { TabelaAnalitica } from './TabelaAnalitica';
import { CentralDeControle } from './CentralDeControle';
import { OnboardingTutorial } from './OnboardingTutorial';
import { MagnificationDock, type DockItemData } from './ui/MagnificationDock';
import { exportReceiptsToExcel } from '../utils/exportExcel';
import { exportReceiptsToPdf } from '../utils/exportPdf';
import { resolveCompanyScopeProfile } from '../utils/filterReceipts';
import {
  BarChart3,
  Table2,
  Sliders,
  Building2,
  FileSpreadsheet,
  FileDown,
  ClipboardPlus,
  Check,
  ChevronRight,
  BookOpen,
  KeyRound,
  AlertTriangle
} from 'lucide-react';

export const PainelAdministrativo: React.FC = () => {
  const {
    adminSection,
    setAdminSection,
    setActiveTab,
    companies,
    selectedCompany,
    selectCompany,
    filters,
    filteredReceipts,
    showToast,
    sessionUser,
    openMasterSecurityModal
  } = useGasReceipts();

  const exportCompanyProfile = useMemo(
    () => resolveCompanyScopeProfile(companies, filters.companyIds, selectedCompany),
    [companies, filters.companyIds, selectedCompany]
  );

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isUnitPopoverOpen, setIsUnitPopoverOpen] = useState(false);
  const closeTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  const navItems: {
    id: AdminSection;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <BarChart3 className="w-5 h-5" />
    },
    {
      id: 'historico',
      label: 'Tabela Analítica',
      icon: <Table2 className="w-5 h-5" />
    },
    {
      id: 'controle',
      label: 'Central de Controle',
      icon: <Sliders className="w-5 h-5" />
    },
    {
      id: 'onboarding',
      label: 'Onboarding',
      icon: <BookOpen className="w-5 h-5" />
    }
  ];

  const handleOpenSidebar = () => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsSidebarOpen(true);
  };

  const handleScheduleCloseSidebar = () => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = window.setTimeout(() => {
      setIsSidebarOpen(false);
      setIsUnitPopoverOpen(false);
      closeTimeoutRef.current = null;
    }, 120);
  };

  const handleCloseSidebar = () => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsSidebarOpen(false);
    setIsUnitPopoverOpen(false);
  };

  const dockItems: DockItemData[] = useMemo(
    () => [
      ...navItems.map(item => {
        const isActive = adminSection === item.id;
        return {
          id: item.id,
          icon: item.icon,
          label: item.label,
          isActive,
          onClick: () => {
            setAdminSection(item.id);
            handleCloseSidebar();
          },
          className: isActive
            ? 'bg-[#17365D] text-white shadow-sm'
            : 'text-slate-500 hover:text-[#17365D] hover:bg-slate-100'
        };
      }),
      {
        id: 'unit-selector',
        dividerBefore: true,
        icon: <Building2 className="w-5 h-5" />,
        label: `Unidade: ${selectedCompany.shortName}`,
        ariaLabel: `Unidade: ${selectedCompany.displayName}`,
        hideTooltip: isUnitPopoverOpen,
        onClick: () => setIsUnitPopoverOpen(v => !v),
        onWrapperMouseEnter: () => setIsUnitPopoverOpen(true),
        onWrapperMouseLeave: () => setIsUnitPopoverOpen(false),
        className: isUnitPopoverOpen
          ? 'bg-sky-100 text-[#17365D]'
          : 'text-[#17365D] hover:bg-slate-100',
        overlayContent: (
          <AnimatePresence>
            {isUnitPopoverOpen && (
              <motion.div
                initial={{ opacity: 0, x: -10, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -8, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-full top-0 pl-2.5 z-50"
              >
                <div className="w-52 bg-white rounded-2xl border border-slate-200 shadow-2xl p-1.5 space-y-1">
                  {companies.map(c => {
                    const isSelected = c.id === selectedCompany.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          if (c.id !== selectedCompany.id) {
                            selectCompany(c.id);
                            showToast(`Unidade alterada para ${c.shortName}.`, 'info');
                          }
                          handleCloseSidebar();
                        }}
                        className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-50 text-[#17365D] font-bold'
                            : 'text-slate-700 hover:bg-slate-50 font-medium'
                        }`}
                      >
                        <span className="truncate">{c.shortName}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#17365D] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )
      },
      {
        id: 'formulario',
        dividerBefore: true,
        icon: <ClipboardPlus className="w-5 h-5" />,
        label: 'Formulário Público',
        onClick: () => {
          setActiveTab('formulario');
          handleCloseSidebar();
        },
        className: 'text-[#17365D] bg-sky-50 hover:bg-sky-100'
      },
      {
        id: 'security-master',
        icon: <KeyRound className="w-5 h-5" />,
        label: 'Senha & Usuários',
        onClick: () => {
          openMasterSecurityModal();
          handleCloseSidebar();
        },
        className: 'text-[#17365D] bg-slate-100 hover:bg-sky-50'
      },
      {
        id: 'export-excel',
        icon: <FileSpreadsheet className="w-5 h-5" />,
        label: 'Exportar Excel',
        onClick: () => {
          if (filteredReceipts.length === 0) {
            showToast('Não há registros para exportar com os filtros atuais.', 'info');
            return;
          }
          try {
            exportReceiptsToExcel(filteredReceipts, exportCompanyProfile);
            showToast('Planilha Excel gerada!', 'success');
          } catch {
            showToast('Erro ao exportar Excel.', 'error');
          }
        },
        className: 'text-white bg-[#107C41] hover:bg-[#0B5A2F]'
      },
      {
        id: 'export-pdf',
        icon: <FileDown className="w-5 h-5" />,
        label: 'Gerar PDF',
        onClick: () => {
          try {
            exportReceiptsToPdf(filteredReceipts, exportCompanyProfile);
            showToast('Relatório PDF gerado!', 'info');
          } catch {
            showToast('Erro ao gerar PDF.', 'error');
          }
        },
        className: 'text-rose-600 bg-slate-100 hover:bg-slate-200'
      }
    ],
    [
      adminSection,
      companies,
      exportCompanyProfile,
      filteredReceipts,
      isUnitPopoverOpen,
      openMasterSecurityModal,
      selectedCompany,
      selectCompany,
      setActiveTab,
      setAdminSection,
      showToast
    ]
  );

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-6">
      {/* Lembrete para trocar a senha inicial Master */}
      {sessionUser?.mustChangePassword && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-950 shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              A conta Master ainda utiliza a senha inicial padrão. Recomendamos definir uma nova senha administrativa.
            </span>
          </div>
          <button
            type="button"
            onClick={openMasterSecurityModal}
            className="px-3 py-1.5 bg-[#17365D] hover:bg-[#0D213A] text-white font-bold rounded-lg text-xs transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-300" />
            <span>Alterar Senha Master</span>
          </button>
        </div>
      )}

      {/* Navegação Compacta Apenas para Telas Menores que lg (Desktop usa exclusivamente o Sidebar) */}
      <div className="lg:hidden mb-5 bg-white rounded-2xl border border-slate-200 p-2 shadow-2xs flex items-center justify-around gap-1.5">
        {navItems.map(item => {
          const isActive = adminSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setAdminSection(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#17365D] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sidebar Desktop Somente Ícones com MagnificationDock — Acionada Apenas ao Passar o Mouse */}
      <div
        className="hidden lg:flex fixed left-0 top-16 bottom-0 z-30 items-center pointer-events-none"
        aria-label="Menu lateral rápido"
      >
        <div className="relative h-full flex items-center pointer-events-none">
          <div
            onMouseEnter={handleOpenSidebar}
            onMouseLeave={handleScheduleCloseSidebar}
            className="pointer-events-auto absolute left-0 top-0 bottom-0 w-5 flex items-center"
          >
            <motion.div
              initial={false}
              animate={{
                opacity: isSidebarOpen ? 0 : 1,
                x: isSidebarOpen ? -14 : 0
              }}
              transition={{
                duration: 0.34,
                ease: [0.16, 1, 0.3, 1]
              }}
              className="w-4 h-20 rounded-r-xl bg-[#17365D]/85 hover:bg-[#17365D] text-sky-200 shadow-md flex items-center justify-center transition-colors duration-200 cursor-pointer transform-gpu"
              title="Passe o mouse para abrir o menu"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </motion.div>
          </div>

          <motion.aside
            initial={false}
            animate={{
              x: isSidebarOpen ? 0 : -76,
              opacity: isSidebarOpen ? 1 : 0,
              scale: isSidebarOpen ? 1 : 0.94
            }}
            transition={{
              duration: 0.42,
              ease: [0.16, 1, 0.3, 1]
            }}
            onMouseEnter={handleOpenSidebar}
            onMouseLeave={handleScheduleCloseSidebar}
            onFocus={handleOpenSidebar}
            onBlur={e => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                handleCloseSidebar();
              }
            }}
            aria-hidden={!isSidebarOpen}
            style={{ pointerEvents: isSidebarOpen ? 'auto' : 'none' }}
            className="pl-2.5 transform-gpu will-change-transform"
          >
            <MagnificationDock
              items={dockItems}
              orientation="vertical"
              baseItemSize={42}
              magnification={56}
              distance={165}
              spring={{ mass: 0.55, stiffness: 130, damping: 19 }}
            />
          </motion.aside>
        </div>
      </div>

      {/* Área Principal do Painel Administrativo */}
      <section className="w-full min-w-0">
        {adminSection === 'dashboard' && <DashboardGerencial />}
        {adminSection === 'historico' && <TabelaAnalitica />}
        {adminSection === 'controle' && <CentralDeControle />}
        {adminSection === 'onboarding' && <OnboardingTutorial />}
      </section>
    </div>
  );
};

export default PainelAdministrativo;
