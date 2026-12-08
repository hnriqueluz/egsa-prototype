import { asc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';
import { hashPassword, verifyPassword } from '../lib/password.ts';

export interface SafePlatformUser {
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

const DEFAULT_ADMIN_SCRYPT_HASH =
  'scrypt$76f64b42c13196ac8f958a45bf8dc608$4283df72458c4da27d25a77c7308ec64b242d9a5113a60b05d5a7d07b84d42e5fd990433445724868fc7309b310d0a7d53b55694a7c3d6cba76db81f57c89a9d';

function toSafeUser(row: typeof users.$inferSelect): SafePlatformUser {
  return {
    id: row.id,
    uid: row.uid,
    username: row.username || row.email,
    email: row.email,
    name: row.name || row.username || 'Administrador',
    role: row.role === 'admin' ? 'admin' : 'operator',
    mustChangePassword: Boolean(row.mustChangePassword),
    active: row.active !== false,
    createdAt: row.createdAt.toISOString()
  };
}

export async function ensureInitialAdminUser(): Promise<void> {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.username, 'admin'))
      .limit(1);

    if (existing.length > 0) {
      const adminRow = existing[0];
      if (!adminRow.passwordHash) {
        const envInitial = process.env.MASTER_ADMIN_INITIAL_PASSWORD?.trim();
        const initialHash = envInitial ? hashPassword(envInitial) : DEFAULT_ADMIN_SCRYPT_HASH;
        await db
          .update(users)
          .set({
            passwordHash: initialHash,
            role: 'admin',
            active: true,
            mustChangePassword: true,
            updatedAt: new Date()
          })
          .where(eq(users.id, adminRow.id));
      }
      return;
    }

    const envInitial = process.env.MASTER_ADMIN_INITIAL_PASSWORD?.trim();
    const initialHash = envInitial ? hashPassword(envInitial) : DEFAULT_ADMIN_SCRYPT_HASH;

    await db
      .insert(users)
      .values({
        uid: 'master-admin',
        username: 'admin',
        passwordHash: initialHash,
        mustChangePassword: true,
        email: 'admin@egsa.local',
        name: 'Administrador Master',
        role: 'admin',
        active: true
      })
      .onConflictDoNothing({ target: users.username });
  } catch (error) {
    console.error('Erro ao garantir conta inicial Master:', error);
    throw new Error('Falha ao inicializar conta administrativa.', { cause: error });
  }
}

export async function authenticateMasterUser(
  rawUsername: string,
  plainPassword: string
): Promise<SafePlatformUser | null> {
  const normalizedUsername = rawUsername.trim().toLowerCase();
  if (!normalizedUsername || !plainPassword) return null;

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.username, normalizedUsername))
    .limit(1);

  if (rows.length === 0) return null;

  const row = rows[0];
  if (row.active === false) return null;

  const valid = verifyPassword(plainPassword, row.passwordHash);
  if (!valid) return null;

  return toSafeUser(row);
}

export async function updateUserPassword(
  userId: number,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true; user: SafePlatformUser } | { ok: false; reason: string }> {
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (rows.length === 0) {
    return { ok: false, reason: 'Usuário não encontrado.' };
  }

  const row = rows[0];
  if (!verifyPassword(currentPassword, row.passwordHash)) {
    return { ok: false, reason: 'Senha atual incorreta.' };
  }

  if (verifyPassword(newPassword, row.passwordHash)) {
    return { ok: false, reason: 'A nova senha deve ser diferente da senha atual.' };
  }

  const nextHash = hashPassword(newPassword);
  const [updated] = await db
    .update(users)
    .set({
      passwordHash: nextHash,
      mustChangePassword: false,
      updatedAt: new Date()
    })
    .where(eq(users.id, userId))
    .returning();

  return { ok: true, user: toSafeUser(updated) };
}

export async function listPlatformUsers(): Promise<SafePlatformUser[]> {
  const rows = await db
    .select()
    .from(users)
    .orderBy(asc(users.id));
  return rows.map(toSafeUser);
}

export async function createPlatformUser(input: {
  username: string;
  name: string;
  email?: string;
  role: 'admin' | 'operator';
  password: string;
}): Promise<SafePlatformUser> {
  const normalizedUsername = input.username.trim().toLowerCase();
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, normalizedUsername))
    .limit(1);

  if (existing.length > 0) {
    throw new Error('Já existe um usuário cadastrado com este login.');
  }

  const passwordHash = hashPassword(input.password);
  const cleanEmail = (input.email || '').trim().toLowerCase() || `${normalizedUsername}@egsa.local`;

  const [created] = await db
    .insert(users)
    .values({
      uid: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      username: normalizedUsername,
      passwordHash,
      mustChangePassword: false,
      email: cleanEmail,
      name: input.name.trim() || normalizedUsername,
      role: input.role,
      active: true
    })
    .returning();

  return toSafeUser(created);
}

export async function updatePlatformUser(
  userId: number,
  patch: {
    name?: string;
    email?: string;
    role?: 'admin' | 'operator';
    active?: boolean;
    newPassword?: string;
  }
): Promise<SafePlatformUser | null> {
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (existing.length === 0) return null;

  const updateFields: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date()
  };

  if (patch.name !== undefined) updateFields.name = patch.name.trim();
  if (patch.email !== undefined) updateFields.email = patch.email.trim().toLowerCase();
  if (patch.role !== undefined) updateFields.role = patch.role;
  if (patch.active !== undefined) updateFields.active = patch.active;
  if (patch.newPassword && patch.newPassword.trim()) {
    updateFields.passwordHash = hashPassword(patch.newPassword.trim());
    updateFields.mustChangePassword = false;
  }

  const [updated] = await db
    .update(users)
    .set(updateFields)
    .where(eq(users.id, userId))
    .returning();

  return toSafeUser(updated);
}

export async function deletePlatformUser(userId: number): Promise<boolean> {
  const deleted = await db
    .delete(users)
    .where(eq(users.id, userId))
    .returning({ id: users.id });
  return deleted.length > 0;
}
