import React, { useState, useEffect, useRef } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import {
  ShieldCheck,
  AlertCircle,
  X,
  Loader2,
  User,
  KeyRound,
  Eye,
  EyeOff
} from 'lucide-react';

export const MasterLoginModal: React.FC = () => {
  const {
    isMasterLoginModalOpen,
    closeMasterLoginModal,
    loginMaster
  } = useGasReceipts();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const usernameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isMasterLoginModalOpen) {
      setErrorMessage('');
      setPassword('');
      setShowPassword(false);
      setTimeout(() => usernameInputRef.current?.focus(), 80);
    }
  }, [isMasterLoginModalOpen]);

  if (!isMasterLoginModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setErrorMessage('Informe seu usuário e senha administrativos.');
      return;
    }

    setIsSubmitting(true);
    try {
      await loginMaster(cleanUsername, password);
      setPassword('');
      closeMasterLoginModal();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Usuário ou senha inválidos. Verifique suas credenciais.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6 flex min-h-full items-center justify-center animate-fade-in"
      onClick={e => {
        if (e.target === e.currentTarget && !isSubmitting) closeMasterLoginModal();
      }}
    >
      <div
        className="relative bg-white rounded-2xl border border-[#E2E8F0] max-w-sm w-full my-auto overflow-hidden animate-scale-up flex flex-col"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="bg-[#17365D] text-white p-4 sm:p-5 border-b border-[#0D213A] relative shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-3 pr-8">
            <img
              src="/assets/aistudio/logo_6bc9fbd0.png"
              alt="EGSA Logo"
              className="h-7 w-auto object-contain shrink-0 brightness-110"
            />
            <div className="border-l border-white/20 pl-3 min-w-0">
              <h3 id="login-modal-title" className="text-sm font-bold text-white leading-tight truncate">
                Acesso Master
              </h3>
              <p className="text-[11px] text-sky-200 leading-tight">
                Painel Administrativo EGSA
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={closeMasterLoginModal}
            className="text-sky-200 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário de Autenticação */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">
              Área restrita à gestão. Informe suas credenciais Master para acessar o painel, relatórios, configurações e onboarding.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700 font-medium"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="leading-snug">{errorMessage}</span>
            </div>
          )}

          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="master-login-username"
                className="text-xs font-semibold text-slate-700 block"
              >
                Usuário
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={usernameInputRef}
                  id="master-login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Digite seu usuário"
                  required
                  className="w-full h-11 pl-9 pr-3 text-sm bg-slate-50 focus:bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 outline-none transition-all text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="master-login-password"
                className="text-xs font-semibold text-slate-700 block"
              >
                Senha
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="master-login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Digite sua senha"
                  required
                  className="w-full h-11 pl-9 pr-10 text-sm bg-slate-50 focus:bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 outline-none transition-all text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 px-4 text-sm font-bold text-white bg-[#17365D] hover:bg-[#0D213A] rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Validando acesso...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-sky-300" />
                  <span>Entrar no Painel Master</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={closeMasterLoginModal}
              className="w-full h-10 px-3 text-xs font-medium text-[#64748B] hover:text-[#0F172A] bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
