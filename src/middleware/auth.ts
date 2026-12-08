import type { Request, Response, NextFunction } from 'express';
import {
  findActiveSession,
  SESSION_TTL_MS
} from '../db/sessions.ts';
import type { SafePlatformUser } from '../db/users.ts';

export const SESSION_COOKIE_NAME = 'egsa_master_session';

export interface AuthRequest extends Request {
  dbUser?: SafePlatformUser;
  sessionToken?: string;
}

export function extractSessionToken(req: Request): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const name = pair.slice(0, idx).trim();
    if (name === SESSION_COOKIE_NAME) {
      const value = pair.slice(idx + 1).trim();
      return decodeURIComponent(value);
    }
  }
  return null;
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (typeof forwardedProto === 'string') {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return Boolean(req.secure);
}

export function setSessionCookie(req: Request, res: Response, rawToken: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`
  ];

  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0'
  ];

  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', parts.join('; '));
}

function isLoopbackHost(host: string): boolean {
  const hostname = host.split(':')[0].toLowerCase();
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

function isOriginAllowed(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;

  const forwardedHost = (req.headers['x-forwarded-host'] || '')
    .toString()
    .split(',')[0]
    .trim()
    .toLowerCase();
  const rawHost = (req.headers.host || '').toString().split(',')[0].trim().toLowerCase();
  const expectedHost = forwardedHost || rawHost;

  if (!expectedHost) return false;

  try {
    const parsedOrigin = new URL(origin);
    const originHost = parsedOrigin.host.toLowerCase();
    if (originHost === expectedHost) {
      return true;
    }

    // Em proxies reversos (ex.: Cloud Run / AI Studio), o proxy encaminha
    // Host: 127.0.0.1:3000 sem x-forwarded-host enquanto o navegador envia Origin HTTPS.
    if (!forwardedHost && isLoopbackHost(rawHost) && parsedOrigin.protocol === 'https:') {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export function verifyCsrfForCookieMutation(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  if (!isOriginAllowed(req)) {
    res.status(403).json({ error: 'Origem da requisição não autorizada.' });
    return;
  }

  const customHeader = req.get('x-requested-with');
  if (customHeader !== 'XMLHttpRequest') {
    res.status(403).json({ error: 'Cabeçalho de segurança ausente na requisição.' });
    return;
  }

  next();
}

export const attachSessionIfPresent = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractSessionToken(req);
    if (token) {
      const user = await findActiveSession(token);
      if (user) {
        req.dbUser = user;
        req.sessionToken = token;
      }
    }
  } catch (error) {
    console.error('Erro ao consultar sessão ativa:', error);
  }
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'Não autorizado: autenticação Master necessária.' });
    return;
  }

  try {
    const user = await findActiveSession(token);
    if (!user) {
      res.status(401).json({ error: 'Não autorizado: sessão inválida ou expirada.' });
      return;
    }
    req.dbUser = user;
    req.sessionToken = token;
    next();
  } catch (error) {
    console.error('Erro ao validar sessão:', error);
    res.status(401).json({ error: 'Não autorizado: falha ao verificar sessão.' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      res.status(403).json({ error: 'Acesso negado: recurso exclusivo do administrador Master.' });
      return;
    }
    next();
  });
};
