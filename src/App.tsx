import React, { Suspense } from 'react';
import { GasReceiptProvider, useGasReceipts } from './context/GasReceiptContext';
import { Header } from './components/Header';
import { PhotoModal } from './components/PhotoModal';
import { ReceiptDetailModal } from './components/ReceiptDetailModal';
import { EditReceiptModal } from './components/EditReceiptModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { MasterLoginModal } from './components/MasterLoginModal';
import { MasterSecurityModal } from './components/MasterSecurityModal';
import { MasterRestrictedView } from './components/MasterRestrictedView';
import { CheckCircle2, AlertCircle, Info, Loader2 } from 'lucide-react';

// Lazy loading dos componentes para performance ótima
const FormularioRecebimento = React.lazy(() =>
  import('./components/FormularioRecebimento').then(m => ({ default: m.FormularioRecebimento }))
);
const PainelAdministrativo = React.lazy(() =>
  import('./components/PainelAdministrativo').then(m => ({ default: m.PainelAdministrativo }))
);

const ViewLoadingFallback: React.FC<{ label?: string }> = ({ label = 'Carregando módulo...' }) => (
  <div className="relative min-h-[60vh] flex flex-col items-center justify-center p-8 text-center animate-fade-in">
    <div className="fixed top-0 left-0 right-0 h-1.5 bg-[#0D213A] z-50 overflow-hidden shadow-md pointer-events-none">
      <div className="h-full bg-gradient-to-r from-sky-400 via-blue-500 to-emerald-400 animate-shimmer-6s w-full rounded-r-full shadow-lg" />
    </div>

    <div className="relative w-14 h-14 rounded-2xl bg-[#17365D] border border-sky-400/40 flex items-center justify-center mb-4 text-sky-300 shadow-xl">
      <Loader2 className="w-7 h-7 animate-spin text-sky-300" />
      <div className="absolute -inset-1 rounded-2xl border border-sky-400/20 animate-ping pointer-events-none" />
    </div>

    <h3 className="text-sm font-bold text-slate-800 tracking-tight">{label}</h3>
    <p className="text-xs text-slate-500 mt-1">Carregando módulos operacionais...</p>
  </div>
);

const MainContent: React.FC = () => {
  const { activeTab, isMasterAuthenticated, authLoading } = useGasReceipts();
  const isProtectedRoute =
    activeTab === 'admin' ||
    activeTab === 'dashboard' ||
    activeTab === 'historico' ||
    activeTab === 'onboarding';

  return (
    <main className={`flex-1 ${activeTab === 'formulario' ? 'pb-24 sm:pb-16' : 'pb-16'}`}>
      <Suspense fallback={<ViewLoadingFallback label="Carregando módulo operacional..." />}>
        {activeTab === 'formulario' && <FormularioRecebimento />}
        {isProtectedRoute &&
          (authLoading ? (
            <ViewLoadingFallback label="Verificando sessão administrativa..." />
          ) : isMasterAuthenticated ? (
            <PainelAdministrativo />
          ) : (
            <MasterRestrictedView tabName="Painel Administrativo" tabKey="admin" />
          ))}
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
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold border ${
          isSuccess
            ? 'bg-[#17365D] text-white border-emerald-400/40 shadow-[#17365D]/30'
            : isError
            ? 'bg-rose-900 text-white border-rose-500/40 shadow-rose-950/30'
            : 'bg-slate-900 text-white border-slate-700 shadow-slate-950/30'
        }`}
      >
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
  return (
    <div className="min-h-screen flex flex-col font-sans selection:bg-[#17365D] selection:text-white bg-slate-50 text-slate-900 transition-colors duration-200">
      <Header />
      <MainContent />
      <PhotoModal />
      <ReceiptDetailModal />
      <EditReceiptModal />
      <DeleteConfirmModal />
      <MasterLoginModal />
      <MasterSecurityModal />
      <ToastNotification />

      {/* Rodapé Corporativo EGSA do Brasil (oculto no mobile durante preenchimento para liberar área de polegar) */}
      <footer className="hidden sm:block bg-[#17365D] text-slate-300 border-t border-[#0D213A] py-6 px-4 text-center text-xs shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-300">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/logo_6bc9fbd0.png"
              alt="EGSA Logo"
              className="h-6 w-auto object-contain brightness-110 drop-shadow"
            />
            <span className="text-xs text-slate-200 font-medium">
              Controle e Gestão de Recebimento de Gases · EGSA do Brasil
            </span>
          </div>
          <div className="text-[11px] text-sky-200/80">
            Ambiente Operacional e Gestão Multiempresa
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
