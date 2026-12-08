import { desc, asc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import { receipts, receiptItems } from './schema.ts';
import type {
  CompanyId,
  DocCheck,
  GasReceipt,
  GasReceiptItem,
  OverallStatus,
  PackageCondition,
  QuantityCheck
} from '../types/index.ts';

function mapDbReceiptToModel(
  row: typeof receipts.$inferSelect,
  itemsRows: (typeof receiptItems.$inferSelect)[]
): GasReceipt {
  const mappedItems: GasReceiptItem[] = itemsRows.map((it) => ({
    id: String(it.id),
    gasId: it.gasId || undefined,
    gasCode: it.gasCode,
    gasName: it.gasName,
    gasFullName: it.gasFullName,
    supplier: it.supplier,
    quantity: Number(it.quantity),
    unit: it.unit,
    conversionFactor: Number(it.conversionFactor),
    convertedQuantity: Number(it.convertedQuantity)
  }));

  return {
    id: String(row.id),
    companyId: row.companyId as CompanyId,
    dateTime: row.dateTime,
    date: row.date,
    time: row.time,
    gasCode: row.gasCode,
    gasName: row.gasName,
    gasFullName: row.gasFullName,
    supplier: row.supplier,
    invoiceNumber: row.invoiceNumber,
    quantity: Number(row.quantity),
    unit: row.unit,
    conversionFactor: Number(row.conversionFactor),
    convertedQuantity: Number(row.convertedQuantity),
    items: mappedItems.length > 0 ? mappedItems : undefined,
    sector: row.sector,
    responsiblePerson: row.responsiblePerson,
    quantityCheck: row.quantityCheck as QuantityCheck,
    packageCondition: row.packageCondition as PackageCondition,
    docCheck: row.docCheck as DocCheck,
    overallStatus: row.overallStatus as OverallStatus,
    observations: row.observations || '',
    photoDataUrl: row.photoDataUrl || '',
    invoiceAttachmentUrl: row.invoiceAttachmentUrl || undefined,
    invoiceAttachmentName: row.invoiceAttachmentName || undefined,
    invoiceAttachmentType: (row.invoiceAttachmentType as 'pdf' | 'image') || undefined,
    createdAt: row.createdAt.toISOString()
  };
}

export async function listReceipts(): Promise<GasReceipt[]> {
  try {
    const rows = await db
      .select()
      .from(receipts)
      .orderBy(desc(receipts.date), desc(receipts.time), desc(receipts.id));

    if (rows.length === 0) return [];

    const receiptIds = rows.map((r) => r.id);
    const itemsRows = await db
      .select()
      .from(receiptItems)
      .where(inArray(receiptItems.receiptId, receiptIds))
      .orderBy(asc(receiptItems.sortOrder), asc(receiptItems.id));

    const itemsByReceiptId = new Map<number, (typeof receiptItems.$inferSelect)[]>();
    for (const item of itemsRows) {
      const existing = itemsByReceiptId.get(item.receiptId) || [];
      existing.push(item);
      itemsByReceiptId.set(item.receiptId, existing);
    }

    return rows.map((row) => mapDbReceiptToModel(row, itemsByReceiptId.get(row.id) || []));
  } catch (error) {
    console.error('Database query failed in listReceipts:', error);
    throw new Error('Não foi possível consultar os recebimentos no banco de dados.', { cause: error });
  }
}

export interface CreateReceiptInput {
  clientRequestId?: string;
  companyId: CompanyId;
  dateTime: string;
  date: string;
  time: string;
  gasCode: string;
  gasName: string;
  gasFullName: string;
  supplier: string;
  invoiceNumber: string;
  quantity: number;
  unit: string;
  conversionFactor: number;
  convertedQuantity: number;
  items?: GasReceiptItem[];
  sector: string;
  responsiblePerson: string;
  quantityCheck: QuantityCheck;
  packageCondition: PackageCondition;
  docCheck: DocCheck;
  overallStatus: OverallStatus;
  observations?: string;
  photoDataUrl?: string;
  invoiceAttachmentUrl?: string;
  invoiceAttachmentName?: string;
  invoiceAttachmentType?: 'pdf' | 'image';
}

export async function createReceipt(
  userId: number | null,
  input: CreateReceiptInput
): Promise<GasReceipt> {
  try {
    return await db.transaction(async (tx) => {
      if (input.clientRequestId) {
        const existing = await tx
          .select()
          .from(receipts)
          .where(eq(receipts.clientRequestId, input.clientRequestId))
          .limit(1);

        if (existing.length > 0) {
          const existingItems = await tx
            .select()
            .from(receiptItems)
            .where(eq(receiptItems.receiptId, existing[0].id))
            .orderBy(asc(receiptItems.sortOrder), asc(receiptItems.id));
          return mapDbReceiptToModel(existing[0], existingItems);
        }
      }

      const [inserted] = await tx
        .insert(receipts)
        .values({
          userId,
          clientRequestId: input.clientRequestId || null,
          companyId: input.companyId,
          dateTime: input.dateTime,
          date: input.date,
          time: input.time,
          gasCode: input.gasCode,
          gasName: input.gasName,
          gasFullName: input.gasFullName,
          supplier: input.supplier,
          invoiceNumber: input.invoiceNumber || 'Sem NF',
          quantity: Number(input.quantity),
          unit: input.unit,
          conversionFactor: Number(input.conversionFactor),
          convertedQuantity: Number(input.convertedQuantity),
          sector: input.sector,
          responsiblePerson: input.responsiblePerson,
          quantityCheck: input.quantityCheck,
          packageCondition: input.packageCondition,
          docCheck: input.docCheck,
          overallStatus: input.overallStatus,
          observations: input.observations || '',
          photoDataUrl: input.photoDataUrl || '',
          invoiceAttachmentUrl: input.invoiceAttachmentUrl || null,
          invoiceAttachmentName: input.invoiceAttachmentName || null,
          invoiceAttachmentType: input.invoiceAttachmentType || null
        })
        .returning();

      const itemsToInsert =
        Array.isArray(input.items) && input.items.length > 0
          ? input.items
          : [
              {
                id: 'item-0',
                gasCode: input.gasCode,
                gasName: input.gasName,
                gasFullName: input.gasFullName,
                supplier: input.supplier,
                quantity: Number(input.quantity),
                unit: input.unit,
                conversionFactor: Number(input.conversionFactor),
                convertedQuantity: Number(input.convertedQuantity)
              }
            ];

      const insertedItems = await tx
        .insert(receiptItems)
        .values(
          itemsToInsert.map((it, idx) => ({
            receiptId: inserted.id,
            gasId: it.gasId || null,
            gasCode: it.gasCode,
            gasName: it.gasName,
            gasFullName: it.gasFullName,
            supplier: it.supplier,
            quantity: Number(it.quantity),
            unit: it.unit,
            conversionFactor: Number(it.conversionFactor),
            convertedQuantity: Number(it.convertedQuantity),
            sortOrder: idx
          }))
        )
        .returning();

      return mapDbReceiptToModel(inserted, insertedItems);
    });
  } catch (error) {
    console.error('Database query failed in createReceipt:', error);
    throw new Error('Falha ao gravar recebimento no banco de dados.', { cause: error });
  }
}

export async function updateReceiptById(
  receiptId: number,
  input: Partial<CreateReceiptInput>
): Promise<GasReceipt | null> {
  try {
    return await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(receipts)
        .where(eq(receipts.id, receiptId))
        .limit(1);

      if (existing.length === 0) {
        return null;
      }

      const updateValues: Partial<typeof receipts.$inferInsert> = {
        updatedAt: new Date()
      };

      if (input.companyId !== undefined) updateValues.companyId = input.companyId;
      if (input.dateTime !== undefined) updateValues.dateTime = input.dateTime;
      if (input.date !== undefined) updateValues.date = input.date;
      if (input.time !== undefined) updateValues.time = input.time;
      if (input.gasCode !== undefined) updateValues.gasCode = input.gasCode;
      if (input.gasName !== undefined) updateValues.gasName = input.gasName;
      if (input.gasFullName !== undefined) updateValues.gasFullName = input.gasFullName;
      if (input.supplier !== undefined) updateValues.supplier = input.supplier;
      if (input.invoiceNumber !== undefined) {
        updateValues.invoiceNumber = input.invoiceNumber || 'Sem NF';
      }
      if (input.quantity !== undefined) updateValues.quantity = Number(input.quantity);
      if (input.unit !== undefined) updateValues.unit = input.unit;
      if (input.conversionFactor !== undefined) {
        updateValues.conversionFactor = Number(input.conversionFactor);
      }
      if (input.convertedQuantity !== undefined) {
        updateValues.convertedQuantity = Number(input.convertedQuantity);
      }
      if (input.sector !== undefined) updateValues.sector = input.sector;
      if (input.responsiblePerson !== undefined) {
        updateValues.responsiblePerson = input.responsiblePerson;
      }
      if (input.quantityCheck !== undefined) updateValues.quantityCheck = input.quantityCheck;
      if (input.packageCondition !== undefined) {
        updateValues.packageCondition = input.packageCondition;
      }
      if (input.docCheck !== undefined) updateValues.docCheck = input.docCheck;
      if (input.overallStatus !== undefined) updateValues.overallStatus = input.overallStatus;
      if (input.observations !== undefined) updateValues.observations = input.observations;
      if (input.photoDataUrl !== undefined) updateValues.photoDataUrl = input.photoDataUrl;
      if (input.invoiceAttachmentUrl !== undefined) {
        updateValues.invoiceAttachmentUrl = input.invoiceAttachmentUrl || null;
      }
      if (input.invoiceAttachmentName !== undefined) {
        updateValues.invoiceAttachmentName = input.invoiceAttachmentName || null;
      }
      if (input.invoiceAttachmentType !== undefined) {
        updateValues.invoiceAttachmentType = input.invoiceAttachmentType || null;
      }

      const [updated] = await tx
        .update(receipts)
        .set(updateValues)
        .where(eq(receipts.id, receiptId))
        .returning();

      let currentItems: (typeof receiptItems.$inferSelect)[] = [];
      if (Array.isArray(input.items) && input.items.length > 0) {
        await tx.delete(receiptItems).where(eq(receiptItems.receiptId, receiptId));
        currentItems = await tx
          .insert(receiptItems)
          .values(
            input.items.map((it, idx) => ({
              receiptId,
              gasId: it.gasId || null,
              gasCode: it.gasCode,
              gasName: it.gasName,
              gasFullName: it.gasFullName,
              supplier: it.supplier,
              quantity: Number(it.quantity),
              unit: it.unit,
              conversionFactor: Number(it.conversionFactor),
              convertedQuantity: Number(it.convertedQuantity),
              sortOrder: idx
            }))
          )
          .returning();
      } else {
        currentItems = await tx
          .select()
          .from(receiptItems)
          .where(eq(receiptItems.receiptId, receiptId))
          .orderBy(asc(receiptItems.sortOrder), asc(receiptItems.id));
      }

      return mapDbReceiptToModel(updated, currentItems);
    });
  } catch (error) {
    console.error('Database query failed in updateReceiptById:', error);
    throw new Error('Falha ao atualizar recebimento no banco de dados.', { cause: error });
  }
}

export async function deleteReceiptById(receiptId: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(receipts)
      .where(eq(receipts.id, receiptId))
      .returning({ id: receipts.id });

    return deleted.length > 0;
  } catch (error) {
    console.error('Database query failed in deleteReceiptById:', error);
    throw new Error('Falha ao excluir recebimento do banco de dados.', { cause: error });
  }
}
