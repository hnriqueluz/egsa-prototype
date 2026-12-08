import type { CompanyConfigOverride, CompanyId, GasReceipt } from '../types';

export interface SessionUser {
  id: number;
  uid: string;
  username: string;
  email: string;
  name: string;
  role: 'admin' | 'operator';
  mustChangePassword: boolean;
  active: boolean;
  createdAt: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 15000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const method = (options.method || 'GET').toUpperCase();
    const headers: Record<string, string> = {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(method !== 'GET' && method !== 'HEAD'
        ? { 'X-Requested-With': 'XMLHttpRequest' }
        : {}),
      ...((options.headers as Record<string, string> | undefined) || {})
    };

    const response = await fetch(url, {
      ...options,
      credentials: 'include',
      headers,
      signal: controller.signal
    });

    let payload: Record<string, unknown> = {};
    try {
      payload = (await response.json()) as Record<string, unknown>;
    } catch {
      // Sem corpo JSON
    }

    if (!response.ok) {
      const msg =
        typeof payload.error === 'string' && payload.error.trim()
          ? payload.error
          : `Erro na comunicação com o servidor (${response.status}).`;
      throw new ApiError(msg, response.status);
    }

    return payload as T;
  } catch (error: unknown) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('Tempo limite excedido ao aguardar confirmação do banco de dados.', 408);
    }
    throw new ApiError(
      error instanceof Error ? error.message : 'Falha de comunicação com o servidor.',
      0
    );
  } finally {
    clearTimeout(timer);
  }
}

// =========================================================================
// Autenticação Master
// =========================================================================
export async function fetchSessionApi(): Promise<{
  authenticated: boolean;
  user: SessionUser | null;
}> {
  return requestJson<{ authenticated: boolean; user: SessionUser | null }>(
    '/api/auth/session',
    { method: 'GET' }
  );
}

export async function loginMasterApi(
  username: string,
  password: string
): Promise<SessionUser> {
  const data = await requestJson<{ user: SessionUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  });
  if (!data.user) {
    throw new ApiError('Resposta inválida ao autenticar.', 500);
  }
  return data.user;
}

export async function logoutMasterApi(): Promise<void> {
  await requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export async function changeMasterPasswordApi(
  currentPassword: string,
  newPassword: string
): Promise<SessionUser> {
  const data = await requestJson<{ user: SessionUser }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword })
  });
  return data.user;
}

// =========================================================================
// Rotas Públicas do Formulário (sem login obrigatório)
// =========================================================================
export async function fetchPublicCompanyConfigsApi(): Promise<
  Partial<Record<CompanyId, CompanyConfigOverride>>
> {
  const data = await requestJson<{
    configs: Partial<Record<CompanyId, CompanyConfigOverride>>;
  }>('/api/public/company-configs', { method: 'GET' });
  return data.configs || {};
}

export type CreateReceiptPayload = Omit<GasReceipt, 'id' | 'createdAt' | 'companyId'> & {
  companyId: CompanyId;
  clientRequestId?: string;
};

export async function createPublicReceiptApi(
  payload: CreateReceiptPayload
): Promise<GasReceipt> {
  const data = await requestJson<{ receipt: GasReceipt }>(
    '/api/public/receipts',
    {
      method: 'POST',
      body: JSON.stringify(payload)
    },
    20000
  );
  if (!data.receipt?.id) {
    throw new ApiError('Resposta inválida ao confirmar gravação no banco de dados.', 500);
  }
  return data.receipt;
}

export async function extractPublicInvoiceOcrApi(
  fileDataUrl: string,
  fileName: string
): Promise<{ invoiceNumber: string }> {
  return requestJson<{ invoiceNumber: string }>(
    '/api/public/ocr',
    {
      method: 'POST',
      body: JSON.stringify({ fileDataUrl, fileName })
    },
    30000
  );
}

// =========================================================================
// Rotas Administrativas Protegidas (Exclusivas Master)
// =========================================================================
export async function fetchReceiptsApi(): Promise<GasReceipt[]> {
  const data = await requestJson<{ receipts: GasReceipt[] }>('/api/receipts', {
    method: 'GET'
  });
  return Array.isArray(data.receipts) ? data.receipts : [];
}

export async function updateReceiptApi(
  id: string,
  patch: Partial<GasReceipt>
): Promise<GasReceipt> {
  const data = await requestJson<{ receipt: GasReceipt }>(
    `/api/receipts/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch)
    },
    20000
  );
  if (!data.receipt?.id) {
    throw new ApiError('Resposta inválida ao confirmar atualização no banco de dados.', 500);
  }
  return data.receipt;
}

export async function deleteReceiptApi(id: string): Promise<string> {
  const data = await requestJson<{ deletedId: string }>(
    `/api/receipts/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    15000
  );
  return data.deletedId || id;
}

export async function fetchCompanyConfigsApi(): Promise<
  Partial<Record<CompanyId, CompanyConfigOverride>>
> {
  const data = await requestJson<{
    configs: Partial<Record<CompanyId, CompanyConfigOverride>>;
  }>('/api/company-configs', { method: 'GET' });
  return data.configs || {};
}

export async function saveCompanyConfigApi(
  companyId: CompanyId,
  config: CompanyConfigOverride
): Promise<CompanyConfigOverride> {
  const data = await requestJson<{ config: CompanyConfigOverride }>(
    `/api/company-configs/${encodeURIComponent(companyId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(config)
    },
    15000
  );
  return data.config;
}

export async function deleteCompanyConfigApi(companyId: CompanyId): Promise<void> {
  await requestJson<{ companyId: string }>(
    `/api/company-configs/${encodeURIComponent(companyId)}`,
    { method: 'DELETE' },
    15000
  );
}

// Gestão de Usuários (Exclusiva Master)
export async function fetchUsersApi(): Promise<SessionUser[]> {
  const data = await requestJson<{ users: SessionUser[] }>('/api/users', { method: 'GET' });
  return Array.isArray(data.users) ? data.users : [];
}

export async function createUserApi(payload: {
  username: string;
  name: string;
  email?: string;
  role: 'admin' | 'operator';
  password: string;
}): Promise<SessionUser> {
  const data = await requestJson<{ user: SessionUser }>('/api/users', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return data.user;
}

export async function updateUserApi(
  id: number,
  patch: {
    name?: string;
    email?: string;
    role?: 'admin' | 'operator';
    active?: boolean;
    newPassword?: string;
  }
): Promise<SessionUser> {
  const data = await requestJson<{ user: SessionUser }>(
    `/api/users/${encodeURIComponent(String(id))}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch)
    }
  );
  return data.user;
}

export async function deleteUserApi(id: number): Promise<void> {
  await requestJson<{ deletedId: string }>(
    `/api/users/${encodeURIComponent(String(id))}`,
    { method: 'DELETE' }
  );
}
