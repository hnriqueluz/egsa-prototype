import React, { useState } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { ShieldCheck, Lock, User, Eye, EyeOff, AlertCircle, X } from 'lucide-react';

export const MasterLoginModal: React.FC = () => {
  const { 
    isMasterLoginModalOpen, 
    closeMasterLoginModal, 
    loginMaster, 
    pendingTabAfterLogin,
    setActiveTab,
    showToast
  } = useGasReceipts();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  if (!isMasterLoginModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!username.trim() || !password.trim()) {
      setErrorMessage('Informe o usuário e a senha.');
      return;
    }

    const success = loginMaster(username.trim().toLowerCase(), password.trim(), rememberMe);
    if (success) {
      const destination = pendingTabAfterLogin || 'dashboard';
      setActiveTab(destination);
      showToast('Login realizado com sucesso.', 'success');
      closeMasterLoginModal();
    } else {
      setErrorMessage('Credenciais inválidas.');
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6 flex min-h-full items-center justify-center animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeMasterLoginModal();
      }}
    >
      <div 
        className="relative bg-white rounded-2xl border border-[#E2E8F0] max-w-sm w-full my-auto overflow-hidden animate-scale-up flex flex-col max-h-[92vh] sm:max-h-none"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="bg-white p-4 sm:p-5 border-b border-[#E2E8F0] relative shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-3 pr-8">
            <img 
              src="/assets/aistudio/logo_6bc9fbd0.png" 
              alt="EGSA Logo" 
              className="h-6 w-auto object-contain shrink-0" 
            />
            <div className="border-l border-[#E5E7EB] pl-3 min-w-0">
              <h3 className="text-sm font-semibold text-[#0F172A] leading-tight truncate">
                Login
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={closeMasterLoginModal}
            className="text-[#64748B] hover:text-[#0F172A] p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="leading-tight">{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Usuário Master */}
            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1.5 uppercase tracking-wider">
                Usuário
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Usuário"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                  autoFocus
                  className="w-full pl-9 pr-3 h-10 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/20 outline-none transition-colors font-medium text-[#0F172A]"
                />
              </div>
            </div>

            {/* Senha */}
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Senha
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full pl-9 pr-9 h-10 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/20 outline-none transition-colors font-medium text-[#0F172A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 p-1.5 text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
                  title={showPassword ? 'Ocultar' : 'Exibir'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Checkbox Lembrar */}
            <div className="flex items-center text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-[#64748B]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-[#2563EB] focus:ring-[#2563EB] border-[#E5E7EB] cursor-pointer"
                />
                <span className="text-xs">Lembrar neste dispositivo</span>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={closeMasterLoginModal}
                className="flex-1 h-10 px-3 text-xs font-medium text-[#64748B] hover:text-[#0F172A] bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 h-10 px-3 text-xs font-medium text-white bg-[#17375E] hover:bg-[#112B4B] rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>Entrar</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
