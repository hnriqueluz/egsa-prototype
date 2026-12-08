import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp
} from 'drizzle-orm/pg-core';
import type { CompanyConfigOverride } from '../types/index.ts';

// 1. Usuários internos da plataforma (autenticação própria com hash seguro)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  username: text('username').unique(),
  passwordHash: text('password_hash'),
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  email: text('email').notNull(),
  name: text('name').notNull().default(''),
  role: text('role').notNull().default('operator'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 2. Sessões persistentes no PostgreSQL (tokens armazenados apenas como hash SHA-256)
export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  tokenHash: text('token_hash').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastSeenAt: timestamp('last_seen_at').defaultNow().notNull()
});

// 3. Recebimentos de gases (envios públicos possuem userId null; admin pode vincular)
export const receipts = pgTable('receipts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  clientRequestId: text('client_request_id').unique(),
  companyId: text('company_id').notNull(),
  dateTime: text('date_time').notNull(),
  date: text('date').notNull(), // YYYY-MM-DD
  time: text('time').notNull(), // HH:mm
  gasCode: text('gas_code').notNull(),
  gasName: text('gas_name').notNull(),
  gasFullName: text('gas_full_name').notNull(),
  supplier: text('supplier').notNull(),
  invoiceNumber: text('invoice_number').notNull(),
  quantity: doublePrecision('quantity').notNull(),
  unit: text('unit').notNull(),
  conversionFactor: doublePrecision('conversion_factor').notNull(),
  convertedQuantity: doublePrecision('converted_quantity').notNull(),
  sector: text('sector').notNull(),
  responsiblePerson: text('responsible_person').notNull(),
  quantityCheck: text('quantity_check').notNull(),
  packageCondition: text('package_condition').notNull(),
  docCheck: text('doc_check').notNull(),
  overallStatus: text('overall_status').notNull(),
  observations: text('observations').notNull().default(''),
  photoDataUrl: text('photo_data_url').notNull().default(''),
  invoiceAttachmentUrl: text('invoice_attachment_url'),
  invoiceAttachmentName: text('invoice_attachment_name'),
  invoiceAttachmentType: text('invoice_attachment_type'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// 4. Itens detalhados de cada recebimento (integridade referencial em cascata)
export const receiptItems = pgTable('receipt_items', {
  id: serial('id').primaryKey(),
  receiptId: integer('receipt_id')
    .references(() => receipts.id, { onDelete: 'cascade' })
    .notNull(),
  gasId: text('gas_id'),
  gasCode: text('gas_code').notNull(),
  gasName: text('gas_name').notNull(),
  gasFullName: text('gas_full_name').notNull(),
  supplier: text('supplier').notNull(),
  quantity: doublePrecision('quantity').notNull(),
  unit: text('unit').notNull(),
  conversionFactor: doublePrecision('conversion_factor').notNull(),
  convertedQuantity: doublePrecision('converted_quantity').notNull(),
  sortOrder: integer('sort_order').notNull().default(0)
});

// 5. Configurações customizadas por Unidade de Negócio (Central de Controle)
export const companyConfigs = pgTable('company_configs', {
  companyId: text('company_id').primaryKey(),
  configJson: jsonb('config_json').$type<CompanyConfigOverride>().notNull(),
  updatedByUserId: integer('updated_by_user_id').references(() => users.id, {
    onDelete: 'set null'
  }),
  updatedBy: text('updated_by').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// Relacionamentos Drizzle
export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  receipts: many(receipts),
  companyConfigs: many(companyConfigs)
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id]
  })
}));

export const receiptsRelations = relations(receipts, ({ one, many }) => ({
  author: one(users, {
    fields: [receipts.userId],
    references: [users.id]
  }),
  items: many(receiptItems)
}));

export const receiptItemsRelations = relations(receiptItems, ({ one }) => ({
  receipt: one(receipts, {
    fields: [receiptItems.receiptId],
    references: [receipts.id]
  })
}));

export const companyConfigsRelations = relations(companyConfigs, ({ one }) => ({
  updatedByUser: one(users, {
    fields: [companyConfigs.updatedByUserId],
    references: [users.id]
  })
}));
