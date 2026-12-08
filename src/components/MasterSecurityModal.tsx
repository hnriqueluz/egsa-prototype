import React, { useEffect, useState } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import {
  createUserApi,
  deleteUserApi,
  fetchUsersApi,
  SessionUser,
  updateUserApi
} from '../data/apiClient';
import {
  ShieldCheck,
  KeyRound,
  Users,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  UserCheck,
  Power,
  Eye,
  EyeOff
} from 'lucide-react';

export const MasterSecurityModal: React.FC = () => {
  const {
    isMasterSecurityModalOpen,
    closeMasterSecurityModal,
    isMasterAuthenticated,
    sessionUser,
    changeMasterPassword,
    showToast
  } = useGasReceipts();

  const [tab, setTab] = useState<'password' | 'users'>('password');

  // Alteração de senha
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [isSavingPwd, setIsSavingPwd] = useState(false);

  // Gestão de usuários
  const [usersList, setUsersList] = useState<SessionUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'operator'>('admin');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  useEffect(() => {
    if (!isMasterSecurityModalOpen) return;
    setPwdError('');
    setPwdSuccess('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setUsersError('');
  }, [isMasterSecurityModalOpen]);

  useEffect(() => {
    if (!isMasterSecurityModalOpen || !isMasterAuthenticated || tab !== 'users') return;
    let active = true;
    setLoadingUsers(true);
    setUsersError('');
    fetchUsersApi()
      .then(list => {
        if (active) setUsersList(list);
      })
      .catch(err => {
        if (active) {
          setUsersError(err instanceof Error ? err.message : 'Erro ao carregar usuários.');
        }
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, [isMasterSecurityModalOpen, isMasterAuthenticated, tab]);

  if (!isMasterSecurityModalOpen || !isMasterAuthenticated) return null;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (!currentPassword || !newPassword) {
      setPwdError('Preencha a senha atual e a nova senha.');
      return;
    }
    if (newPassword.length < 6) {
      setPwdError('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('A confirmação da nova senha não confere.');
      return;
    }

    setIsSavingPwd(true);
    try {
      await changeMasterPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdSuccess('Senha atualizada com segurança no banco de dados.');
    } catch (err) {
      setPwdError(err instanceof Error ? err.message : 'Não foi possível alterar a senha.');
    } finally {
      setIsSavingPwd(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsersError('');

    if (!newUsername.trim() || !newName.trim() || newUserPassword.length < 6) {
      setUsersError('Informe usuário válido, nome e senha com pelo menos 6 caracteres.');
      return;
    }

    setIsCreatingUser(true);
    try {
      const created = await createUserApi({
        username: newUsername.trim().toLowerCase(),
        name: newName.trim(),
        email: newEmail.trim() || undefined,
        role: newUserRole,
        password: newUserPassword
      });
      setUsersList(prev => [...prev, created]);
      setNewUsername('');
      setNewName('');
      setNewEmail('');
      setNewUserPassword('');
      showToast(`Usuário "${created.username}" criado com sucesso.`, 'success');
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Erro ao criar usuário.');
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleToggleActive = async (target: SessionUser) => {
    try {
      const updated = await updateUserApi(target.id, { active: !target.active });
      setUsersList(prev => prev.map(u => (u.id === target.id ? updated : u)));
      showToast(
        updated.active ? `Usuário "${updated.username}" ativado.` : `Usuário "${updated.username}" desativado.`,
        'info'
      );
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Erro ao atualizar status do usuário.');
    }
  };

  const handleToggleRole = async (target: SessionUser) => {
    const nextRole = target.role === 'admin' ? 'operator' : 'admin';
    try {
      const updated = await updateUserApi(target.id, { role: nextRole });
      setUsersList(prev => prev.map(u => (u.id === target.id ? updated : u)));
      showToast(`Perfil de "${updated.username}" atualizado.`, 'success');
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Erro ao alterar perfil.');
    }
  };

  const handleDeleteUser = async (target: SessionUser) => {
    try {
      await deleteUserApi(target.id);
      setUsersList(prev => prev.filter(u => u.id !== target.id));
      showToast(`Usuário "${target.username}" excluído.`, 'info');
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Erro ao excluir usuário.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6 flex min-h-full items-center justify-center animate-fade-in"
      onClick={closeMasterSecurityModal}
    >
      <div
        className="relative bg-white rounded-2xl border border-slate-200 max-w-xl w-full my-auto overflow-hidden shadow-2xl animate-scale-up"
        role="dialog"
        aria-modal="true"
        aria-labelledby="security-modal-title"
        onClick={e => e.stopPropagation()}
      >
        <div className="bg-[#17365D] text-white px-5 py-4 flex items-center justify-between border-b border-[#0D213A]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-sky-300" />
            <div>
              <h3 id="security-modal-title" className="text-sm font-bold">
                Segurança Master & Usuários
              </h3>
              <p className="text-[11px] text-sky-200">
                Conectado como {sessionUser?.name} ({sessionUser?.username})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeMasterSecurityModal}
            className="text-sky-200 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-abas */}
        <div className="px-5 pt-4 flex gap-2 border-b border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => setTab('password')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              tab === 'password'
                ? 'border-[#17365D] text-[#17365D] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Alterar Senha</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('users')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              tab === 'users'
                ? 'border-[#17365D] text-[#17365D] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Usuários e Permissões</span>
          </button>
        </div>

        <div className="p-5">
          {tab === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
              {sessionUser?.mustChangePassword && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Você ainda está usando a senha inicial de acesso. Defina uma senha personalizada para maior segurança.
                </div>
              )}

              {pwdError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{pwdError}</span>
                </div>
              )}

              {pwdSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{pwdSuccess}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Senha Atual</label>
                <div className="relative">
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder="Digite sua senha atual"
                    required
                    className="w-full h-10 pl-3 pr-9 text-sm bg-slate-50 focus:bg-white border border-slate-300 rounded-xl outline-none focus:border-[#0284C7]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(v => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Nova Senha (mín. 6 caracteres)
                  </label>
                  <div className="relative">
                    <input
                      type={showNew ? 'text' : 'password'}
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="Nova senha"
                      required
                      minLength={6}
                      className="w-full h-10 pl-3 pr-9 text-sm bg-slate-50 focus:bg-white border border-slate-300 rounded-xl outline-none focus:border-[#0284C7]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(v => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Confirmar Nova Senha
                  </label>
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova senha"
                    required
                    minLength={6}
                    className="w-full h-10 px-3 text-sm bg-slate-50 focus:bg-white border border-slate-300 rounded-xl outline-none focus:border-[#0284C7]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeMasterSecurityModal}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={isSavingPwd}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#17365D] hover:bg-[#0D213A] rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isSavingPwd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Salvar Nova Senha</span>
                </button>
              </div>
            </form>
          )}

          {tab === 'users' && (
            <div className="space-y-4">
              {usersError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{usersError}</span>
                </div>
              )}

              <form onSubmit={handleCreateUser} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <h4 className="text-xs font-bold text-[#17365D] flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Cadastrar Novo Usuário Administrativo</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newUsername}
                    onChange={e => setNewUsername(e.target.value)}
                    placeholder="Login (ex: joao.silva)"
                    required
                    className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#0284C7]"
                  />
                  <input
                    type="text"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    placeholder="Nome completo"
                    required
                    className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#0284C7]"
                  />
                  <input
                    type="password"
                    value={newUserPassword}
                    onChange={e => setNewUserPassword(e.target.value)}
                    placeholder="Senha inicial (mín. 6 caracteres)"
                    required
                    minLength={6}
                    className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#0284C7]"
                  />
                  <select
                    value={newUserRole}
                    onChange={e => setNewUserRole(e.target.value as 'admin' | 'operator')}
                    className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#0284C7]"
                  >
                    <option value="admin">Master / Administrador</option>
                    <option value="operator">Operador (Sem acesso ao Painel)</option>
                  </select>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isCreatingUser}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#17365D] hover:bg-[#0D213A] rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isCreatingUser ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>Adicionar Usuário</span>
                  </button>
                </div>
              </form>

              <div className="max-h-60 overflow-y-auto space-y-2">
                {loadingUsers ? (
                  <div className="py-6 flex items-center justify-center text-xs text-slate-500 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Carregando usuários...</span>
                  </div>
                ) : (
                  usersList.map(u => {
                    const isSelf = sessionUser?.id === u.id;
                    return (
                      <div
                        key={u.id}
                        className="p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-[#17365D]" />
                            <span className="text-xs font-bold text-slate-900">{u.name}</span>
                            <span className="text-[11px] font-mono text-slate-500">({u.username})</span>
                            {isSelf && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-sky-100 text-[#17365D] rounded">
                                Você
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Perfil: <strong>{u.role === 'admin' ? 'Master' : 'Operador'}</strong> ·{' '}
                            {u.active ? 'Ativo' : 'Desativado'}
                          </div>
                        </div>

                        {!isSelf && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleRole(u)}
                              className="px-2 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                            >
                              {u.role === 'admin' ? 'Tornar Operador' : 'Tornar Master'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(u)}
                              className={`p-1.5 rounded-lg cursor-pointer ${
                                u.active
                                  ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                              title={u.active ? 'Desativar conta' : 'Reativar conta'}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title="Excluir usuário"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
