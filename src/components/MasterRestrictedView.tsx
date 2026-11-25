import React from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { Lock, ArrowLeft, User } from 'lucide-react';
import { ViewTab } from '../types';

interface Props {
  tabName: string;
  tabKey: ViewTab;
}

export const MasterRestrictedView: React.FC<Props> = ({ tabName, tabKey }) => {
  const { openMasterLoginModal, setActiveTab } = useGasReceipts();

  return (
    <div className="max-w-xl mx-auto py-10 px-4 animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-md text-center p-6 sm:p-8 space-y-4">
        <div className="w-14 h-14 bg-slate-100 border border-slate-200 text-[#17365D] rounded-2xl flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-6 h-6" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-[#17365D]">
            {tabName} — Acesso Restrito
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Faça login para acessar este módulo.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
          <button
            onClick={() => setActiveTab('formulario')}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Formulário</span>
          </button>

          <button
            onClick={() => openMasterLoginModal(tabKey)}
            className="w-full sm:w-auto px-5 py-2 text-xs font-bold text-white bg-[#17365D] hover:bg-[#0D213A] rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <User className="w-4 h-4 text-sky-300" />
            <span>Login</span>
          </button>
        </div>
      </div>
    </div>
  );
};
