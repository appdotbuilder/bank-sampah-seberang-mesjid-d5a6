import { serial, text, pgTable, timestamp, numeric, integer, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Define enum for user roles
export const userRoleEnum = pgEnum('user_role', ['admin', 'petugas', 'nasabah']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  role: userRoleEnum('role').notNull(),
  username: text('username').notNull().unique(),
  password: text('password').notNull(), // Will store hashed password
  nama: text('nama').notNull(),
  nik: text('nik').notNull(),
  alamat: text('alamat').notNull(),
  instansi: text('instansi').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Nasabah table
export const nasabahTable = pgTable('nasabah', {
  id: serial('id').primaryKey(),
  kode: text('kode').notNull().unique(),
  nama: text('nama').notNull(),
  nik: text('nik').notNull(),
  alamat: text('alamat').notNull(),
  instansi: text('instansi').notNull(),
  saldo: numeric('saldo', { precision: 15, scale: 2 }).notNull().default('0'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Petugas table
export const petugasTable = pgTable('petugas', {
  id: serial('id').primaryKey(),
  kode: text('kode').notNull().unique(),
  nama: text('nama').notNull(),
  nik: text('nik').notNull(),
  alamat: text('alamat').notNull(),
  instansi: text('instansi').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Jenis Sampah table
export const jenisSampahTable = pgTable('jenis_sampah', {
  id: serial('id').primaryKey(),
  kode: text('kode').notNull().unique(),
  nama: text('nama').notNull(),
  harga_beli: numeric('harga_beli', { precision: 10, scale: 2 }).notNull(),
  harga_jual: numeric('harga_jual', { precision: 10, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Pengepul table
export const pengepulTable = pgTable('pengepul', {
  id: serial('id').primaryKey(),
  kode: text('kode').notNull().unique(),
  nama: text('nama').notNull(),
  alamat: text('alamat').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Transaksi Setoran table
export const transaksiSetoranTable = pgTable('transaksi_setoran', {
  id: serial('id').primaryKey(),
  nasabah_id: integer('nasabah_id').notNull().references(() => nasabahTable.id),
  petugas_id: integer('petugas_id').notNull().references(() => petugasTable.id),
  jenis_sampah_id: integer('jenis_sampah_id').notNull().references(() => jenisSampahTable.id),
  berat: numeric('berat', { precision: 10, scale: 2 }).notNull(),
  nilai: numeric('nilai', { precision: 15, scale: 2 }).notNull(),
  tanggal: timestamp('tanggal').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Transaksi Tarik table
export const transaksiTarikTable = pgTable('transaksi_tarik', {
  id: serial('id').primaryKey(),
  nasabah_id: integer('nasabah_id').notNull().references(() => nasabahTable.id),
  petugas_id: integer('petugas_id').notNull().references(() => petugasTable.id),
  jumlah: numeric('jumlah', { precision: 15, scale: 2 }).notNull(),
  tanggal: timestamp('tanggal').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Transaksi Pengepul table
export const transaksiPengepulTable = pgTable('transaksi_pengepul', {
  id: serial('id').primaryKey(),
  pengepul_id: integer('pengepul_id').notNull().references(() => pengepulTable.id),
  jenis_sampah_id: integer('jenis_sampah_id').notNull().references(() => jenisSampahTable.id),
  berat: numeric('berat', { precision: 10, scale: 2 }).notNull(),
  harga_jual: numeric('harga_jual', { precision: 10, scale: 2 }).notNull(),
  total: numeric('total', { precision: 15, scale: 2 }).notNull(),
  tanggal: timestamp('tanggal').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Define relationships
export const nasabahRelations = relations(nasabahTable, ({ many }) => ({
  transaksiSetoran: many(transaksiSetoranTable),
  transaksiTarik: many(transaksiTarikTable),
}));

export const petugasRelations = relations(petugasTable, ({ many }) => ({
  transaksiSetoran: many(transaksiSetoranTable),
  transaksiTarik: many(transaksiTarikTable),
}));

export const jenisSampahRelations = relations(jenisSampahTable, ({ many }) => ({
  transaksiSetoran: many(transaksiSetoranTable),
  transaksiPengepul: many(transaksiPengepulTable),
}));

export const pengepulRelations = relations(pengepulTable, ({ many }) => ({
  transaksiPengepul: many(transaksiPengepulTable),
}));

export const transaksiSetoranRelations = relations(transaksiSetoranTable, ({ one }) => ({
  nasabah: one(nasabahTable, {
    fields: [transaksiSetoranTable.nasabah_id],
    references: [nasabahTable.id],
  }),
  petugas: one(petugasTable, {
    fields: [transaksiSetoranTable.petugas_id],
    references: [petugasTable.id],
  }),
  jenisSampah: one(jenisSampahTable, {
    fields: [transaksiSetoranTable.jenis_sampah_id],
    references: [jenisSampahTable.id],
  }),
}));

export const transaksiTarikRelations = relations(transaksiTarikTable, ({ one }) => ({
  nasabah: one(nasabahTable, {
    fields: [transaksiTarikTable.nasabah_id],
    references: [nasabahTable.id],
  }),
  petugas: one(petugasTable, {
    fields: [transaksiTarikTable.petugas_id],
    references: [petugasTable.id],
  }),
}));

export const transaksiPengepulRelations = relations(transaksiPengepulTable, ({ one }) => ({
  pengepul: one(pengepulTable, {
    fields: [transaksiPengepulTable.pengepul_id],
    references: [pengepulTable.id],
  }),
  jenisSampah: one(jenisSampahTable, {
    fields: [transaksiPengepulTable.jenis_sampah_id],
    references: [jenisSampahTable.id],
  }),
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;

export type Nasabah = typeof nasabahTable.$inferSelect;
export type NewNasabah = typeof nasabahTable.$inferInsert;

export type Petugas = typeof petugasTable.$inferSelect;
export type NewPetugas = typeof petugasTable.$inferInsert;

export type JenisSampah = typeof jenisSampahTable.$inferSelect;
export type NewJenisSampah = typeof jenisSampahTable.$inferInsert;

export type Pengepul = typeof pengepulTable.$inferSelect;
export type NewPengepul = typeof pengepulTable.$inferInsert;

export type TransaksiSetoran = typeof transaksiSetoranTable.$inferSelect;
export type NewTransaksiSetoran = typeof transaksiSetoranTable.$inferInsert;

export type TransaksiTarik = typeof transaksiTarikTable.$inferSelect;
export type NewTransaksiTarik = typeof transaksiTarikTable.$inferInsert;

export type TransaksiPengepul = typeof transaksiPengepulTable.$inferSelect;
export type NewTransaksiPengepul = typeof transaksiPengepulTable.$inferInsert;

// Export all tables for proper query building
export const tables = {
  users: usersTable,
  nasabah: nasabahTable,
  petugas: petugasTable,
  jenisSampah: jenisSampahTable,
  pengepul: pengepulTable,
  transaksiSetoran: transaksiSetoranTable,
  transaksiTarik: transaksiTarikTable,
  transaksiPengepul: transaksiPengepulTable,
};