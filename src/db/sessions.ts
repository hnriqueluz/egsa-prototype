import { createHash, randomBytes } from 'crypto';
import { and, eq, gt, ne } from 'drizzle-orm';
import { db } from './index.ts';
import { sessions, users } from './schema.ts';
import type { SafePlatformUser } from './users.ts';

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias

function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export async function createSession(userId: number): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    tokenHash,
    userId,
    expiresAt
  });

  return { rawToken, expiresAt };
}

export async function findActiveSession(rawToken: string): Promise<SafePlatformUser | null> {
  if (!rawToken || rawToken.length < 32) return null;

  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const rows = await db
    .select({
      sessionId: sessions.id,
      lastSeenAt: sessions.lastSeenAt,
      user: users
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);

  if (rows.length === 0) return null;

  const { sessionId, lastSeenAt, user } = rows[0];
  if (user.active === false) {
    return null;
  }

  // Atualiza lastSeenAt apenas a cada 5 minutos para economizar escritas
  if (now.getTime() - lastSeenAt.getTime() > 5 * 60 * 1000) {
    await db
      .update(sessions)
      .set({ lastSeenAt: now })
      .where(eq(sessions.id, sessionId));
  }

  return {
    id: user.id,
    uid: user.uid,
    username: user.username || user.email,
    email: user.email,
    name: user.name || user.username || 'Administrador',
    role: user.role === 'admin' ? 'admin' : 'operator',
    mustChangePassword: Boolean(user.mustChangePassword),
    active: Boolean(user.active),
    createdAt: user.createdAt.toISOString()
  };
}

export async function revokeSession(rawToken: string): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}

export async function revokeUserSessions(userId: number, keepRawToken?: string): Promise<void> {
  if (keepRawToken) {
    const keepHash = hashToken(keepRawToken);
    await db
      .delete(sessions)
      .where(and(eq(sessions.userId, userId), ne(sessions.tokenHash, keepHash)));
    return;
  }
  await db.delete(sessions).where(eq(sessions.userId, userId));
}
