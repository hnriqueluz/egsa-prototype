import React, { Suspense } from 'react';
import { GasReceiptProvider, useGasReceipts } from './context/GasReceiptContext';
import { Header } from './components/Header';
import { WelcomeLanding } from './components/WelcomeLanding';
import { PhotoModal } from './components/PhotoModal';
import { ReceiptDetailModal } from './components/ReceiptDetailModal';
import { EditReceiptModal } from './components/EditReceiptModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { MasterLoginModal } from './components/MasterLoginModal';
import { MasterRestrictedView } from './components/MasterRestrictedView';
import { CheckCircle2, AlertCircle, Info, User, Home, Loader2 } from 'lucide-react';

// Lazy loading dos componentes pesados para otimizar o First Contentful Paint (FCP) na landing
const FormularioRecebimento = React.lazy(() => 
  import('./components/FormularioRecebimento').then(m => ({ default: m.FormularioRecebimento }))
);
const DashboardGerencial = React.lazy(() => 
  import('./components/DashboardGerencial').then(m => ({ default: m.DashboardGerencial }))
);
const TabelaAnalitica = React.lazy(() => 
  import('./components/TabelaAnalitica').then(m => ({ default: m.TabelaAnalitica }))
);

const ViewLoadingFallback: React.FC<{ label?: string }> = ({ label = 'Carregando módulo...' }) => (
  <div className="relative min-h-[60vh] flex flex-col items-center justify-center p-8 text-center animate-fade-in">
    {/* Fixed Top Linear Progress Bar for Suspense Module Loading */}
    <div className="fixed top-0 left-0 right-0 h-1.5 bg-[#0D213A] z-50 overflow-hidden shadow-md pointer-events-none">
      <div className="h-full bg-gradient-to-r from-sky-400 via-blue-500 to-emerald-400 animate-shimmer-6s w-full rounded-r-full shadow-lg" />
    </div>

    <div className="relative w-14 h-14 rounded-2xl bg-[#17365D] border border-sky-400/40 flex items-center justify-center mb-4 text-sky-300 shadow-xl">
      <Loader2 className="w-7 h-7 animate-spin text-sky-300" />
      <div className="absolute -inset-1 rounded-2xl border border-sky-400/20 animate-ping pointer-events-none" />
    </div>
    
    <h3 className="text-sm font-bold text-slate-800 tracking-tight">{label}</h3>
    <p className="text-xs text-slate-500 mt-1">Carregando módulos otimizados com React.lazy...</p>
  </div>
);

const MainContent: React.FC = () => {
  const { activeTab, isMasterAuthenticated, accessMode, selectWelcomeMode, openMasterLoginModal } = useGasReceipts();

  if (accessMode === 'welcome') {
    return (
      <main className="flex-1 pb-16">
        <WelcomeLanding />
      </main>
    );
  }

  if (accessMode === 'patio' && !isMasterAuthenticated) {
    return (
      <main className="flex-1 pb-16">
        {/* Banner de atalho */}
        <div className="max-w-4xl mx-auto pt-4 px-4">
          <div className="bg-[#17365D] border border-sky-500/30 rounded-xl px-4 py-2.5 text-white flex items-center justify-between gap-2 shadow-md">
            <span className="text-xs font-bold text-white tracking-wide flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Formulário de Recebimento
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={selectWelcomeMode}
                className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Início</span>
              </button>
              <button
                onClick={() => openMasterLoginModal('dashboard')}
                className="px-2.5 py-1 text-xs font-bold text-white bg-[#17365D] hover:bg-[#0D213A] rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1"
              >
                <User className="w-3.5 h-3.5 text-sky-300" />
                <span>Login</span>
              </button>
            </div>
          </div>
        </div>

        <Suspense fallback={<ViewLoadingFallback label="Carregando Formulário..." />}>
          <FormularioRecebimento />
        </Suspense>
      </main>
    );
  }

  return (
    <main className="flex-1 pb-16">
      <Suspense fallback={<ViewLoadingFallback label="Carregando módulo operacional..." />}>
        {activeTab === 'formulario' && <FormularioRecebimento />}
        {activeTab === 'dashboard' && (
          isMasterAuthenticated ? (
            <DashboardGerencial />
          ) : (
            <MasterRestrictedView tabName="O Dashboard" tabKey="dashboard" />
          )
        )}
        {activeTab === 'historico' && (
          isMasterAuthenticated ? (
            <TabelaAnalitica />
          ) : (
            <MasterRestrictedView tabName="A Tabela" tabKey="historico" />
          )
        )}
      </Suspense>
    </main>
  );
};

const ToastNotification: React.FC = () => {
  const { toastMessage } = useGasReceipts();
  if (!toastMessage) return null;

  const isSuccess = toastMessage.type === 'success';
  const isError = toastMessage.type === 'error';

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm pointer-events-auto transition-all animate-bounce-subtle">
      <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold border ${
        isSuccess 
          ? 'bg-[#17365D] text-white border-emerald-400/40 shadow-[#17365D]/30' 
          : isError
          ? 'bg-rose-900 text-white border-rose-500/40 shadow-rose-950/30'
          : 'bg-slate-900 text-white border-slate-700 shadow-slate-950/30'
      }`}>
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        ) : isError ? (
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
        ) : (
          <Info className="w-4 h-4 text-sky-400 shrink-0" />
        )}
        <span className="leading-snug">{toastMessage.text}</span>
      </div>
    </div>
  );
};

function AppContent() {
  const { accessMode } = useGasReceipts();
  const isWelcome = accessMode === 'welcome';

  return (
    <div className={`min-h-screen flex flex-col font-sans selection:bg-[#17365D] selection:text-white transition-colors duration-300 ${
      isWelcome ? 'bg-[#0B192C] text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      <Header />
      <MainContent />
      <PhotoModal />
      <ReceiptDetailModal />
      <EditReceiptModal />
      <DeleteConfirmModal />
      <MasterLoginModal />
      <ToastNotification />
      
      {/* Rodapé Refinado e Alinhado ao Tema Dark EGSA */}
      <footer className="bg-[#0B192C] text-slate-300 border-t border-sky-900/40 py-6 px-4 text-center text-xs shadow-inner">
        <div className="max-w-7xl mx-auto flex items-center justify-center">
          <div className="p-1 rounded-lg bg-white/5 border border-white/10 backdrop-blur-sm">
            <img 
              src="/assets/aistudio/logo_6bc9fbd0.png" 
              alt="EGSA Logo" 
              className="h-6 w-auto object-contain brightness-110 drop-shadow" 
            />
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <GasReceiptProvider>
      <AppContent />
    </GasReceiptProvider>
  );
}
