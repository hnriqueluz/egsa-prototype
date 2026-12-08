import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { companyConfigs } from './schema.ts';
import type { CompanyConfigOverride, CompanyId } from '../types/index.ts';

export async function listCompanyConfigs(): Promise<Partial<Record<CompanyId, CompanyConfigOverride>>> {
  try {
    const rows = await db.select().from(companyConfigs);
    const result: Partial<Record<CompanyId, CompanyConfigOverride>> = {};
    for (const row of rows) {
      result[row.companyId as CompanyId] = {
        ...row.configJson,
        companyId: row.companyId as CompanyId,
        updatedAt: row.updatedAt.toISOString(),
        updatedBy: row.updatedBy || row.configJson.updatedBy
      };
    }
    return result;
  } catch (error) {
    console.error('Database query failed in listCompanyConfigs:', error);
    throw new Error('Falha ao carregar configurações das unidades.', { cause: error });
  }
}

export async function upsertCompanyConfig(
  companyId: CompanyId,
  config: CompanyConfigOverride,
  userId: number,
  updatedBy: string
): Promise<CompanyConfigOverride> {
  try {
    const now = new Date();
    const sanitizedConfig: CompanyConfigOverride = {
      ...config,
      companyId,
      updatedAt: now.toISOString(),
      updatedBy
    };

    const [saved] = await db
      .insert(companyConfigs)
      .values({
        companyId,
        configJson: sanitizedConfig,
        updatedByUserId: userId,
        updatedBy,
        updatedAt: now
      })
      .onConflictDoUpdate({
        target: companyConfigs.companyId,
        set: {
          configJson: sanitizedConfig,
          updatedByUserId: userId,
          updatedBy,
          updatedAt: now
        }
      })
      .returning();

    return {
      ...saved.configJson,
      companyId,
      updatedAt: saved.updatedAt.toISOString(),
      updatedBy: saved.updatedBy
    };
  } catch (error) {
    console.error('Database query failed in upsertCompanyConfig:', error);
    throw new Error('Falha ao salvar configuração da unidade.', { cause: error });
  }
}

export async function deleteCompanyConfig(companyId: CompanyId): Promise<boolean> {
  try {
    const deleted = await db
      .delete(companyConfigs)
      .where(eq(companyConfigs.companyId, companyId))
      .returning({ companyId: companyConfigs.companyId });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database query failed in deleteCompanyConfig:', error);
    throw new Error('Falha ao restaurar configuração padrão da unidade.', { cause: error });
  }
}
