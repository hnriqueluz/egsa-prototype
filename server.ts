import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  attachSessionIfPresent,
  clearSessionCookie,
  extractSessionToken,
  requireAdmin,
  setSessionCookie,
  verifyCsrfForCookieMutation
} from './src/middleware/auth.ts';
import type { AuthRequest } from './src/middleware/auth.ts';
import {
  ensureInitialAdminUser,
  authenticateMasterUser,
  updateUserPassword,
  listPlatformUsers,
  createPlatformUser,
  updatePlatformUser,
  deletePlatformUser
} from './src/db/users.ts';
import {
  createSession,
  revokeSession,
  revokeUserSessions
} from './src/db/sessions.ts';
import {
  listReceipts,
  createReceipt,
  updateReceiptById,
  deleteReceiptById
} from './src/db/receipts.ts';
import {
  listCompanyConfigs,
  upsertCompanyConfig,
  deleteCompanyConfig
} from './src/db/companyConfigs.ts';
import { isValidCompanyId, calculateOverallStatus } from './src/data/companies.ts';
import type {
  CompanyConfigOverride,
  CompanyId,
  DocCheck,
  GasReceiptItem,
  PackageCondition,
  QuantityCheck
} from './src/types/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '15mb' }));

// Cabeçalhos de segurança padrão
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'camera=*, microphone=*, geolocation=*');
  next();
});

// Proteção CSRF para todas as mutações em /api/*
app.use('/api', verifyCsrfForCookieMutation);

// Controle simples contra força bruta no login Master
const loginFailures = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_FAILURES = 8;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;

function getLoginAttemptKey(req: express.Request, username: string): string {
  const ip = req.ip || 'unknown';
  return `${ip}:${username.trim().toLowerCase()}`;
}

function isLoginRateLimited(key: string): boolean {
  const rec = loginFailures.get(key);
  if (!rec) return false;
  if (Date.now() > rec.resetAt) {
    loginFailures.delete(key);
    return false;
  }
  return rec.count >= MAX_LOGIN_FAILURES;
}

function recordLoginFailure(key: string): void {
  const now = Date.now();
  const current = loginFailures.get(key);
  if (!current || now > current.resetAt) {
    loginFailures.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return;
  }
  current.count += 1;
}

function clearLoginFailures(key: string): void {
  loginFailures.delete(key);
}

// Validação de data YYYY-MM-DD real
function isValidDateIso(dateStr: unknown): dateStr is string {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d &&
    y >= 2020 &&
    y <= 2100
  );
}

// Validação de horário HH:mm
function isValidTimeStr(timeStr: unknown): timeStr is string {
  if (typeof timeStr !== 'string' || !/^\d{2}:\d{2}$/.test(timeStr)) return false;
  const [h, m] = timeStr.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

function normalizeBinaryCheck(val: unknown): 'Conforme' | 'Não conforme' | null {
  if (val === 'Conforme' || val === 'Não conforme') return val;
  return null;
}

function parsePositiveId(raw: string | string[] | undefined): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val || !/^\d+$/.test(val)) return null;
  const num = Number(val);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function sanitizeItems(rawItems: unknown): GasReceiptItem[] | null {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return null;
  const cleaned: GasReceiptItem[] = [];
  for (let i = 0; i < rawItems.length; i++) {
    const it = rawItems[i] as Record<string, unknown>;
    if (!it || typeof it !== 'object') return null;
    const quantity = Number(it.quantity);
    const conversionFactor = Number(it.conversionFactor);
    const convertedQuantity = Number(it.convertedQuantity);
    const gasName = typeof it.gasName === 'string' ? it.gasName.trim() : '';
    const gasFullName = typeof it.gasFullName === 'string' ? it.gasFullName.trim() : gasName;
    const gasCode = typeof it.gasCode === 'string' ? it.gasCode.trim() : '';
    const supplier = typeof it.supplier === 'string' ? it.supplier.trim() : '';
    const unit = typeof it.unit === 'string' ? it.unit.trim() : '';

    if (!gasName || !unit || !Number.isFinite(quantity) || quantity <= 0) {
      return null;
    }

    cleaned.push({
      id: typeof it.id === 'string' && it.id ? it.id : `item-${i}`,
      gasId: typeof it.gasId === 'string' && it.gasId ? it.gasId : undefined,
      gasCode: gasCode.slice(0, 60),
      gasName: gasName.slice(0, 250),
      gasFullName: gasFullName.slice(0, 300),
      supplier: supplier.slice(0, 100),
      quantity,
      unit: unit.slice(0, 40),
      conversionFactor: Number.isFinite(conversionFactor) && conversionFactor > 0 ? conversionFactor : 1,
      convertedQuantity: Number.isFinite(convertedQuantity) && convertedQuantity >= 0 ? convertedQuantity : quantity
    });
  }
  return cleaned;
}

function validateAndBuildReceiptInput(body: Record<string, unknown>) {
  const companyId = typeof body.companyId === 'string' && isValidCompanyId(body.companyId)
    ? (body.companyId as CompanyId)
    : null;

  if (!companyId) {
    return { ok: false as const, error: 'Unidade de negócio inválida.' };
  }
  if (!isValidDateIso(body.date)) {
    return { ok: false as const, error: 'Data de recebimento inválida (esperado AAAA-MM-DD).' };
  }
  if (!isValidTimeStr(body.time)) {
    return { ok: false as const, error: 'Horário de recebimento inválido (esperado HH:MM).' };
  }

  const sector = typeof body.sector === 'string' ? body.sector.trim() : '';
  const responsiblePerson =
    typeof body.responsiblePerson === 'string' ? body.responsiblePerson.trim() : '';

  if (!sector || !responsiblePerson) {
    return { ok: false as const, error: 'Setor e responsável pelo recebimento são obrigatórios.' };
  }

  const quantityCheck = normalizeBinaryCheck(body.quantityCheck) as QuantityCheck | null;
  const packageCondition = normalizeBinaryCheck(body.packageCondition) as PackageCondition | null;
  const docCheck = normalizeBinaryCheck(body.docCheck) as DocCheck | null;

  if (!quantityCheck || !packageCondition || !docCheck) {
    return { ok: false as const, error: 'Checklist de conferência inválido.' };
  }

  const sanitizedItems = sanitizeItems(body.items);
  const quantity = Number(body.quantity);
  const conversionFactor = Number(body.conversionFactor);
  const convertedQuantity = Number(body.convertedQuantity);
  const gasName = typeof body.gasName === 'string' ? body.gasName.trim() : '';
  const gasFullName = typeof body.gasFullName === 'string' ? body.gasFullName.trim() : gasName;
  const gasCode = typeof body.gasCode === 'string' ? body.gasCode.trim() : '';
  const supplier = typeof body.supplier === 'string' ? body.supplier.trim() : '';
  const unit = typeof body.unit === 'string' ? body.unit.trim() : '';

  if (!gasName || !unit || !Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false as const, error: 'Dados do gás e quantidade devem ser válidos e maiores que zero.' };
  }

  const serverOverallStatus = calculateOverallStatus(
    quantityCheck,
    packageCondition,
    docCheck
  );

  return {
    ok: true as const,
    data: {
      clientRequestId:
        typeof body.clientRequestId === 'string' && body.clientRequestId.trim()
          ? body.clientRequestId.trim().slice(0, 100)
          : undefined,
      companyId,
      dateTime: `${body.date}T${body.time}:00`,
      date: body.date,
      time: body.time,
      gasCode: gasCode.slice(0, 60),
      gasName: gasName.slice(0, 250),
      gasFullName: gasFullName.slice(0, 300),
      supplier: supplier.slice(0, 100),
      invoiceNumber:
        typeof body.invoiceNumber === 'string' && body.invoiceNumber.trim()
          ? body.invoiceNumber.trim().slice(0, 95)
          : 'Sem NF',
      quantity,
      unit: unit.slice(0, 40),
      conversionFactor: Number.isFinite(conversionFactor) && conversionFactor > 0 ? conversionFactor : 1,
      convertedQuantity: Number.isFinite(convertedQuantity) && convertedQuantity >= 0 ? convertedQuantity : quantity,
      items: sanitizedItems || undefined,
      sector: sector.slice(0, 95),
      responsiblePerson: responsiblePerson.slice(0, 95),
      quantityCheck,
      packageCondition,
      docCheck,
      overallStatus: serverOverallStatus,
      observations: typeof body.observations === 'string' ? body.observations.slice(0, 2000) : '',
      photoDataUrl: typeof body.photoDataUrl === 'string' ? body.photoDataUrl : '',
      invoiceAttachmentUrl:
        typeof body.invoiceAttachmentUrl === 'string' && body.invoiceAttachmentUrl
          ? body.invoiceAttachmentUrl
          : undefined,
      invoiceAttachmentName:
        typeof body.invoiceAttachmentName === 'string' && body.invoiceAttachmentName
          ? body.invoiceAttachmentName.slice(0, 200)
          : undefined,
      invoiceAttachmentType:
        body.invoiceAttachmentType === 'pdf' || body.invoiceAttachmentType === 'image'
          ? (body.invoiceAttachmentType as 'pdf' | 'image')
          : undefined
    }
  };
}

async function runInvoiceOcr(fileDataUrl: string): Promise<string> {
  const matches = fileDataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!matches) {
    throw new Error('Formato de arquivo inválido.');
  }

  const mimeType = matches[1];
  const base64Data = matches[2];

  if (!mimeType.includes('pdf') && !mimeType.startsWith('image/')) {
    throw new Error('Tipo de arquivo não suportado para leitura.');
  }

  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Serviço OCR não configurado no servidor.');
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });

  const prompt = `Analise este documento de Nota Fiscal (NF / NF-e) e identifique o número da Nota Fiscal.
Retorne um objeto JSON estrito com o seguinte formato:
{
  "invoiceNumber": "número da nota fiscal encontrado ou string vazia se não identificado"
}`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        inlineData: {
          mimeType: mimeType.includes('pdf') ? 'application/pdf' : mimeType,
          data: base64Data
        }
      },
      prompt
    ],
    config: {
      responseMimeType: 'application/json'
    }
  });

  const responseText = response.text || '{}';
  let result = { invoiceNumber: '' };
  try {
    result = JSON.parse(responseText);
  } catch {
    const foundMatch = responseText.match(/\d{4,9}/);
    if (foundMatch) {
      result.invoiceNumber = foundMatch[0];
    }
  }

  return result.invoiceNumber || '';
}

// =========================================================================
// Health Checks
// =========================================================================
app.get('/healthz', (_req, res) => res.status(200).send('OK'));
app.get('/health', (_req, res) => res.status(200).send('OK'));
app.get('/api/health', (_req, res) => res.status(200).json({ status: 'ok' }));

// =========================================================================
// Autenticação Própria Master / Administrador
// =========================================================================
app.get('/api/auth/session', attachSessionIfPresent, (req: AuthRequest, res) => {
  if (!req.dbUser) {
    return res.json({ authenticated: false, user: null });
  }
  return res.json({
    authenticated: true,
    user: req.dbUser
  });
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const body = (req.body || {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      return res.status(400).json({ error: 'Informe usuário e senha para continuar.' });
    }

    const attemptKey = getLoginAttemptKey(req, username);
    if (isLoginRateLimited(attemptKey)) {
      return res.status(429).json({
        error: 'Muitas tentativas incorretas. Aguarde alguns minutos e tente novamente.'
      });
    }

    const authenticatedUser = await authenticateMasterUser(username, password);
    if (!authenticatedUser) {
      recordLoginFailure(attemptKey);
      return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
    }

    if (authenticatedUser.role !== 'admin') {
      return res.status(403).json({
        error: 'Esta conta não possui perfil administrativo Master.'
      });
    }

    clearLoginFailures(attemptKey);

    const { rawToken } = await createSession(authenticatedUser.id);
    setSessionCookie(req, res, rawToken);

    return res.json({ user: authenticatedUser });
  } catch (error) {
    console.error('Erro em POST /api/auth/login:', error);
    return res.status(500).json({ error: 'Falha ao processar autenticação.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    const token = extractSessionToken(req);
    if (token) {
      await revokeSession(token);
    }
    clearSessionCookie(req, res);
    return res.json({ ok: true });
  } catch (error) {
    console.error('Erro em POST /api/auth/logout:', error);
    clearSessionCookie(req, res);
    return res.status(500).json({ error: 'Falha ao encerrar sessão.' });
  }
});

app.post('/api/auth/change-password', requireAdmin, async (req: AuthRequest, res) => {
  try {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'Sessão inválida.' });
    }
    const body = (req.body || {}) as { currentPassword?: unknown; newPassword?: unknown };
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Informe a senha atual e a nova senha.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }

    const result = await updateUserPassword(req.dbUser.id, currentPassword, newPassword);
    if (result.ok === false) {
      return res.status(400).json({ error: result.reason });
    }

    await revokeUserSessions(req.dbUser.id, req.sessionToken);
    return res.json({ user: result.user });
  } catch (error) {
    console.error('Erro em POST /api/auth/change-password:', error);
    return res.status(500).json({ error: 'Falha ao atualizar a senha.' });
  }
});

// =========================================================================
// Rotas Públicas Estritamente Restritas ao Formulário de Recebimento
// =========================================================================
app.get('/api/public/company-configs', async (_req, res) => {
  try {
    const fullConfigs = await listCompanyConfigs();
    const publicConfigs: Partial<Record<CompanyId, Omit<CompanyConfigOverride, 'updatedBy'>>> = {};

    (Object.keys(fullConfigs) as CompanyId[]).forEach((companyId) => {
      const cfg = fullConfigs[companyId];
      if (!cfg) return;
      const { updatedBy: _omit, ...safeConfig } = cfg;
      publicConfigs[companyId] = safeConfig;
    });

    return res.json({ configs: publicConfigs });
  } catch (error) {
    console.error('Erro em GET /api/public/company-configs:', error);
    return res.status(500).json({ error: 'Falha ao carregar configurações das unidades.' });
  }
});

app.post('/api/public/receipts', attachSessionIfPresent, async (req: AuthRequest, res) => {
  try {
    const parsed = validateAndBuildReceiptInput((req.body || {}) as Record<string, unknown>);
    if (parsed.ok === false) {
      return res.status(400).json({ error: parsed.error });
    }

    const created = await createReceipt(req.dbUser?.id ?? null, parsed.data);
    return res.status(201).json({ receipt: created });
  } catch (error) {
    console.error('Erro em POST /api/public/receipts:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Falha ao salvar recebimento.'
    });
  }
});

app.post('/api/public/ocr', async (req, res) => {
  try {
    const { fileDataUrl } = req.body as { fileDataUrl?: string };
    if (!fileDataUrl || typeof fileDataUrl !== 'string') {
      return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'Serviço OCR não configurado no servidor.' });
    }
    const invoiceNumber = await runInvoiceOcr(fileDataUrl);
    return res.json({ invoiceNumber });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Falha ao processar OCR da Nota Fiscal.';
    const status = message.includes('inválido') || message.includes('suportado') ? 400 : 500;
    return res.status(status).json({ error: message });
  }
});

// =========================================================================
// Rotas Administrativas Protegidas (Exclusivas Master)
// =========================================================================
app.get('/api/me', requireAdmin, (req: AuthRequest, res) => {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Usuário não autenticado.' });
  }
  return res.json(req.dbUser);
});

app.get('/api/receipts', requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const rows = await listReceipts();
    return res.json({ receipts: rows });
  } catch (error: unknown) {
    console.error('Erro em GET /api/receipts:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Falha ao carregar recebimentos.'
    });
  }
});

app.post('/api/receipts', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const parsed = validateAndBuildReceiptInput((req.body || {}) as Record<string, unknown>);
    if (parsed.ok === false) {
      return res.status(400).json({ error: parsed.error });
    }
    const created = await createReceipt(req.dbUser?.id ?? null, parsed.data);
    return res.status(201).json({ receipt: created });
  } catch (error: unknown) {
    console.error('Erro em POST /api/receipts:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Falha ao salvar recebimento.'
    });
  }
});

app.patch('/api/receipts/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const receiptId = parsePositiveId(req.params.id);
    if (!receiptId) {
      return res.status(400).json({ error: 'Identificador de recebimento inválido.' });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const patch: Record<string, unknown> = {};

    if (body.companyId !== undefined) {
      if (typeof body.companyId !== 'string' || !isValidCompanyId(body.companyId)) {
        return res.status(400).json({ error: 'Unidade de negócio inválida.' });
      }
      patch.companyId = body.companyId;
    }

    if (body.date !== undefined) {
      if (!isValidDateIso(body.date)) {
        return res.status(400).json({ error: 'Data inválida.' });
      }
      patch.date = body.date;
    }

    if (body.time !== undefined) {
      if (!isValidTimeStr(body.time)) {
        return res.status(400).json({ error: 'Horário inválido.' });
      }
      patch.time = body.time;
    }

    if (typeof patch.date === 'string' && typeof patch.time === 'string') {
      patch.dateTime = `${patch.date}T${patch.time}:00`;
    } else if (typeof body.dateTime === 'string') {
      patch.dateTime = body.dateTime;
    }

    if (body.sector !== undefined) {
      const s = typeof body.sector === 'string' ? body.sector.trim() : '';
      if (!s) return res.status(400).json({ error: 'Setor não pode ficar vazio.' });
      patch.sector = s.slice(0, 95);
    }

    if (body.responsiblePerson !== undefined) {
      const rp = typeof body.responsiblePerson === 'string' ? body.responsiblePerson.trim() : '';
      if (!rp) return res.status(400).json({ error: 'Responsável não pode ficar vazio.' });
      patch.responsiblePerson = rp.slice(0, 95);
    }

    if (body.invoiceNumber !== undefined) {
      patch.invoiceNumber =
        typeof body.invoiceNumber === 'string' && body.invoiceNumber.trim()
          ? body.invoiceNumber.trim().slice(0, 95)
          : 'Sem NF';
    }

    if (body.items !== undefined) {
      const items = sanitizeItems(body.items);
      if (!items) {
        return res.status(400).json({ error: 'Itens do recebimento inválidos.' });
      }
      patch.items = items;
    }

    if (body.gasCode !== undefined) patch.gasCode = String(body.gasCode).slice(0, 60);
    if (body.gasName !== undefined) patch.gasName = String(body.gasName).slice(0, 250);
    if (body.gasFullName !== undefined) patch.gasFullName = String(body.gasFullName).slice(0, 300);
    if (body.supplier !== undefined) patch.supplier = String(body.supplier).slice(0, 100);
    if (body.unit !== undefined) patch.unit = String(body.unit).slice(0, 40);
    if (body.quantity !== undefined) {
      const q = Number(body.quantity);
      if (!Number.isFinite(q) || q <= 0) {
        return res.status(400).json({ error: 'Quantidade deve ser maior que zero.' });
      }
      patch.quantity = q;
    }
    if (body.conversionFactor !== undefined) {
      const cf = Number(body.conversionFactor);
      if (!Number.isFinite(cf) || cf <= 0) {
        return res.status(400).json({ error: 'Fator de conversão inválido.' });
      }
      patch.conversionFactor = cf;
    }
    if (body.convertedQuantity !== undefined) {
      const cq = Number(body.convertedQuantity);
      if (!Number.isFinite(cq) || cq < 0) {
        return res.status(400).json({ error: 'Quantidade convertida inválida.' });
      }
      patch.convertedQuantity = cq;
    }

    const qCheck = body.quantityCheck !== undefined ? normalizeBinaryCheck(body.quantityCheck) : undefined;
    const pCheck = body.packageCondition !== undefined ? normalizeBinaryCheck(body.packageCondition) : undefined;
    const dCheck = body.docCheck !== undefined ? normalizeBinaryCheck(body.docCheck) : undefined;
    if (qCheck === null || pCheck === null || dCheck === null) {
      return res.status(400).json({ error: 'Status de conferência inválido.' });
    }
    if (qCheck) patch.quantityCheck = qCheck;
    if (pCheck) patch.packageCondition = pCheck;
    if (dCheck) patch.docCheck = dCheck;

    if (qCheck && pCheck && dCheck) {
      patch.overallStatus = calculateOverallStatus(qCheck, pCheck, dCheck);
    } else if (
      body.overallStatus === 'conforme' ||
      body.overallStatus === 'divergencia' ||
      body.overallStatus === 'pendente'
    ) {
      patch.overallStatus = body.overallStatus;
    }

    if (body.observations !== undefined) {
      patch.observations = typeof body.observations === 'string' ? body.observations.slice(0, 2000) : '';
    }
    if (body.photoDataUrl !== undefined) {
      patch.photoDataUrl = typeof body.photoDataUrl === 'string' ? body.photoDataUrl : '';
    }
    if (body.invoiceAttachmentUrl !== undefined) {
      patch.invoiceAttachmentUrl =
        typeof body.invoiceAttachmentUrl === 'string' ? body.invoiceAttachmentUrl : '';
    }
    if (body.invoiceAttachmentName !== undefined) {
      patch.invoiceAttachmentName =
        typeof body.invoiceAttachmentName === 'string' ? body.invoiceAttachmentName.slice(0, 200) : '';
    }
    if (body.invoiceAttachmentType !== undefined) {
      patch.invoiceAttachmentType =
        body.invoiceAttachmentType === 'pdf' || body.invoiceAttachmentType === 'image'
          ? body.invoiceAttachmentType
          : undefined;
    }

    const updated = await updateReceiptById(receiptId, patch);
    if (!updated) {
      return res.status(404).json({ error: 'Recebimento não encontrado.' });
    }

    return res.json({ receipt: updated });
  } catch (error: unknown) {
    console.error('Erro em PATCH /api/receipts/:id:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Falha ao atualizar recebimento.'
    });
  }
});

app.delete('/api/receipts/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const receiptId = parsePositiveId(req.params.id);
    if (!receiptId) {
      return res.status(400).json({ error: 'Identificador de recebimento inválido.' });
    }

    const deleted = await deleteReceiptById(receiptId);
    if (!deleted) {
      return res.status(404).json({ error: 'Recebimento não encontrado.' });
    }

    return res.json({ deletedId: String(receiptId) });
  } catch (error: unknown) {
    console.error('Erro em DELETE /api/receipts/:id:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Falha ao excluir recebimento.'
    });
  }
});

app.get('/api/company-configs', requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const configs = await listCompanyConfigs();
    return res.json({ configs });
  } catch (error: unknown) {
    console.error('Erro em GET /api/company-configs:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Falha ao carregar configurações.'
    });
  }
});

app.put('/api/company-configs/:companyId', requireAdmin, async (req: AuthRequest, res) => {
  try {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'Sessão inválida.' });
    }
    const rawCompanyId = req.params.companyId;
    const companyId = Array.isArray(rawCompanyId) ? rawCompanyId[0] : rawCompanyId;
    if (!isValidCompanyId(companyId)) {
      return res.status(400).json({ error: 'Código de unidade inválido.' });
    }

    const config = req.body as CompanyConfigOverride;
    if (!config || !Array.isArray(config.gasCatalog) || !Array.isArray(config.sectors)) {
      return res.status(400).json({ error: 'Estrutura de configuração inválida.' });
    }

    const saved = await upsertCompanyConfig(
      companyId,
      config,
      req.dbUser.id,
      req.dbUser.username || req.dbUser.name || 'admin'
    );
    return res.json({ config: saved });
  } catch (error: unknown) {
    console.error('Erro em PUT /api/company-configs/:companyId:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Falha ao salvar configurações da unidade.'
    });
  }
});

app.delete('/api/company-configs/:companyId', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const rawCompanyId = req.params.companyId;
    const companyId = Array.isArray(rawCompanyId) ? rawCompanyId[0] : rawCompanyId;
    if (!isValidCompanyId(companyId)) {
      return res.status(400).json({ error: 'Código de unidade inválido.' });
    }

    await deleteCompanyConfig(companyId);
    return res.json({ companyId });
  } catch (error: unknown) {
    console.error('Erro em DELETE /api/company-configs/:companyId:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Falha ao restaurar configurações.'
    });
  }
});

// Gestão de usuários administrativos (exclusiva Master)
app.get('/api/users', requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const list = await listPlatformUsers();
    return res.json({ users: list });
  } catch (error) {
    console.error('Erro em GET /api/users:', error);
    return res.status(500).json({ error: 'Falha ao listar usuários.' });
  }
});

app.post('/api/users', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = body.role === 'operator' ? 'operator' : 'admin';

    if (!username || !/^[a-z0-9._-]{3,40}$/.test(username)) {
      return res.status(400).json({
        error: 'Usuário deve ter entre 3 e 40 caracteres (letras minúsculas, números, ponto, traço ou sublinhado).'
      });
    }
    if (!name) {
      return res.status(400).json({ error: 'Informe o nome de exibição do usuário.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    const created = await createPlatformUser({ username, name, email, role, password });
    return res.status(201).json({ user: created });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Falha ao criar usuário.';
    const status = message.includes('Já existe') ? 409 : 500;
    return res.status(status).json({ error: message });
  }
});

app.patch('/api/users/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = parsePositiveId(req.params.id);
    if (!targetId) {
      return res.status(400).json({ error: 'Identificador de usuário inválido.' });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const patch: {
      name?: string;
      email?: string;
      role?: 'admin' | 'operator';
      active?: boolean;
      newPassword?: string;
    } = {};

    if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
    if (typeof body.email === 'string') patch.email = body.email.trim();
    if (body.role === 'admin' || body.role === 'operator') {
      if (req.dbUser?.id === targetId && body.role !== 'admin') {
        return res.status(400).json({ error: 'Você não pode rebaixar seu próprio usuário.' });
      }
      patch.role = body.role;
    }
    if (typeof body.active === 'boolean') {
      if (req.dbUser?.id === targetId && !body.active) {
        return res.status(400).json({ error: 'Você não pode desativar sua própria conta.' });
      }
      patch.active = body.active;
    }
    if (typeof body.newPassword === 'string' && body.newPassword.length > 0) {
      if (body.newPassword.length < 6) {
        return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
      }
      patch.newPassword = body.newPassword;
    }

    const updated = await updatePlatformUser(targetId, patch);
    if (!updated) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }

    if (patch.active === false || patch.role === 'operator' || patch.newPassword) {
      await revokeUserSessions(targetId, req.dbUser?.id === targetId ? req.sessionToken : undefined);
    }

    return res.json({ user: updated });
  } catch (error) {
    console.error('Erro em PATCH /api/users/:id:', error);
    return res.status(500).json({ error: 'Falha ao atualizar usuário.' });
  }
});

app.delete('/api/users/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = parsePositiveId(req.params.id);
    if (!targetId) {
      return res.status(400).json({ error: 'Identificador de usuário inválido.' });
    }
    if (req.dbUser?.id === targetId) {
      return res.status(400).json({ error: 'Não é possível excluir a conta atualmente conectada.' });
    }

    const deleted = await deletePlatformUser(targetId);
    if (!deleted) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }

    return res.json({ deletedId: String(targetId) });
  } catch (error) {
    console.error('Erro em DELETE /api/users/:id:', error);
    return res.status(500).json({ error: 'Falha ao excluir usuário.' });
  }
});

// Rota OCR protegida (legado/admin)
app.post('/api/ocr', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { fileDataUrl } = req.body as { fileDataUrl?: string };
    if (!fileDataUrl || typeof fileDataUrl !== 'string') {
      return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'Serviço OCR não configurado no servidor.' });
    }
    const invoiceNumber = await runInvoiceOcr(fileDataUrl);
    return res.json({ invoiceNumber });
  } catch (err) {
    console.error('Erro no OCR da NF:', err);
    return res.status(500).json({ error: 'Falha ao processar OCR da Nota Fiscal.' });
  }
});

// Bloquear qualquer outra chamada desconhecida em /api como JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint de API não encontrado.' });
});

// Inicializar Vite (dev) ou servir build estático (prod)
async function setupFrontendAndStart() {
  await ensureInitialAdminUser();

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
    } else {
      app.use(express.static(__dirname));
    }

    app.get('*', (_req, res) => {
      const rootDistIndex = path.join(__dirname, 'dist', 'index.html');
      if (fs.existsSync(rootDistIndex)) {
        return res.sendFile(rootDistIndex);
      }
      return res.sendFile(path.join(__dirname, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[EGSA DO BRASIL] Servidor ativo na porta ${PORT} (${IS_PROD ? 'produção' : 'desenvolvimento'})`);
  });
}

setupFrontendAndStart().catch((err) => {
  console.error('Falha crítica ao iniciar servidor:', err);
  process.exit(1);
});
