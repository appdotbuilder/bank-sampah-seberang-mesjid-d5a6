import { z } from 'zod';

// Enum for user roles
export const userRoleEnum = z.enum(['admin', 'petugas', 'nasabah']);
export type UserRole = z.infer<typeof userRoleEnum>;

// User schema
export const userSchema = z.object({
  id: z.number(),
  role: userRoleEnum,
  username: z.string(),
  password: z.string(), // This will be hashed
  nama: z.string(),
  nik: z.string(),
  alamat: z.string(),
  instansi: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

// Nasabah schema
export const nasabahSchema = z.object({
  id: z.number(),
  kode: z.string(),
  nama: z.string(),
  nik: z.string(),
  alamat: z.string(),
  instansi: z.string(),
  saldo: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Nasabah = z.infer<typeof nasabahSchema>;

// Petugas schema
export const petugasSchema = z.object({
  id: z.number(),
  kode: z.string(),
  nama: z.string(),
  nik: z.string(),
  alamat: z.string(),
  instansi: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Petugas = z.infer<typeof petugasSchema>;

// Jenis Sampah schema
export const jenisSampahSchema = z.object({
  id: z.number(),
  kode: z.string(),
  nama: z.string(),
  harga_beli: z.number(),
  harga_jual: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type JenisSampah = z.infer<typeof jenisSampahSchema>;

// Pengepul schema
export const pengepulSchema = z.object({
  id: z.number(),
  kode: z.string(),
  nama: z.string(),
  alamat: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Pengepul = z.infer<typeof pengepulSchema>;

// Transaksi Setoran schema
export const transaksiSetoranSchema = z.object({
  id: z.number(),
  nasabah_id: z.number(),
  petugas_id: z.number(),
  jenis_sampah_id: z.number(),
  berat: z.number(),
  nilai: z.number(),
  tanggal: z.coerce.date(),
  created_at: z.coerce.date()
});

export type TransaksiSetoran = z.infer<typeof transaksiSetoranSchema>;

// Transaksi Tarik schema
export const transaksiTarikSchema = z.object({
  id: z.number(),
  nasabah_id: z.number(),
  petugas_id: z.number(),
  jumlah: z.number(),
  tanggal: z.coerce.date(),
  created_at: z.coerce.date()
});

export type TransaksiTarik = z.infer<typeof transaksiTarikSchema>;

// Transaksi Pengepul schema
export const transaksiPengepulSchema = z.object({
  id: z.number(),
  pengepul_id: z.number(),
  jenis_sampah_id: z.number(),
  berat: z.number(),
  harga_jual: z.number(),
  total: z.number(),
  tanggal: z.coerce.date(),
  created_at: z.coerce.date()
});

export type TransaksiPengepul = z.infer<typeof transaksiPengepulSchema>;

// Input schemas for creating entities

export const createUserInputSchema = z.object({
  role: userRoleEnum,
  username: z.string().min(1),
  password: z.string().min(6),
  nama: z.string().min(1),
  nik: z.string().min(1),
  alamat: z.string().min(1),
  instansi: z.string().min(1)
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

export const createNasabahInputSchema = z.object({
  kode: z.string().min(1),
  nama: z.string().min(1),
  nik: z.string().min(1),
  alamat: z.string().min(1),
  instansi: z.string().min(1),
  saldo: z.number().default(0)
});

export type CreateNasabahInput = z.infer<typeof createNasabahInputSchema>;

export const createPetugasInputSchema = z.object({
  kode: z.string().min(1),
  nama: z.string().min(1),
  nik: z.string().min(1),
  alamat: z.string().min(1),
  instansi: z.string().min(1)
});

export type CreatePetugasInput = z.infer<typeof createPetugasInputSchema>;

export const createJenisSampahInputSchema = z.object({
  kode: z.string().min(1),
  nama: z.string().min(1),
  harga_beli: z.number().positive(),
  harga_jual: z.number().positive()
});

export type CreateJenisSampahInput = z.infer<typeof createJenisSampahInputSchema>;

export const createPengepulInputSchema = z.object({
  kode: z.string().min(1),
  nama: z.string().min(1),
  alamat: z.string().min(1)
});

export type CreatePengepulInput = z.infer<typeof createPengepulInputSchema>;

export const createTransaksiSetoranInputSchema = z.object({
  nasabah_id: z.number(),
  petugas_id: z.number(),
  jenis_sampah_id: z.number(),
  berat: z.number().positive(),
  tanggal: z.coerce.date().optional() // If not provided, use current date
});

export type CreateTransaksiSetoranInput = z.infer<typeof createTransaksiSetoranInputSchema>;

export const createTransaksiTarikInputSchema = z.object({
  nasabah_id: z.number(),
  petugas_id: z.number(),
  jumlah: z.number().positive(),
  tanggal: z.coerce.date().optional() // If not provided, use current date
});

export type CreateTransaksiTarikInput = z.infer<typeof createTransaksiTarikInputSchema>;

export const createTransaksiPengepulInputSchema = z.object({
  pengepul_id: z.number(),
  jenis_sampah_id: z.number(),
  berat: z.number().positive(),
  harga_jual: z.number().positive(),
  tanggal: z.coerce.date().optional() // If not provided, use current date
});

export type CreateTransaksiPengepulInput = z.infer<typeof createTransaksiPengepulInputSchema>;

// Update schemas

export const updateUserInputSchema = z.object({
  id: z.number(),
  role: userRoleEnum.optional(),
  username: z.string().min(1).optional(),
  password: z.string().min(6).optional(),
  nama: z.string().min(1).optional(),
  nik: z.string().min(1).optional(),
  alamat: z.string().min(1).optional(),
  instansi: z.string().min(1).optional()
});

export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;

export const updateNasabahInputSchema = z.object({
  id: z.number(),
  kode: z.string().min(1).optional(),
  nama: z.string().min(1).optional(),
  nik: z.string().min(1).optional(),
  alamat: z.string().min(1).optional(),
  instansi: z.string().min(1).optional(),
  saldo: z.number().optional()
});

export type UpdateNasabahInput = z.infer<typeof updateNasabahInputSchema>;

export const updateJenisSampahInputSchema = z.object({
  id: z.number(),
  kode: z.string().min(1).optional(),
  nama: z.string().min(1).optional(),
  harga_beli: z.number().positive().optional(),
  harga_jual: z.number().positive().optional()
});

export type UpdateJenisSampahInput = z.infer<typeof updateJenisSampahInputSchema>;

// Authentication schema
export const loginInputSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
});

export type LoginInput = z.infer<typeof loginInputSchema>;

export const authResponseSchema = z.object({
  success: z.boolean(),
  user: userSchema.omit({ password: true }).optional(),
  message: z.string().optional()
});

export type AuthResponse = z.infer<typeof authResponseSchema>;

// Dashboard data schema
export const dashboardDataSchema = z.object({
  total_nasabah: z.number(),
  total_petugas: z.number(),
  total_jenis_sampah: z.number(),
  total_transaksi_setoran: z.number(),
  total_saldo_nasabah: z.number(),
  total_stok_sampah: z.number(),
  total_sampah_terkirim: z.number(),
  keuntungan: z.number(),
  recent_transaksi_tarik: z.array(transaksiTarikSchema)
});

export type DashboardData = z.infer<typeof dashboardDataSchema>;

// Laporan query schema
export const laporanQuerySchema = z.object({
  start_date: z.coerce.date(),
  end_date: z.coerce.date(),
  nasabah_id: z.number().optional()
});

export type LaporanQuery = z.infer<typeof laporanQuerySchema>;