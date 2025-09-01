import { db } from '../db';
import { 
  transaksiPengepulTable, 
  pengepulTable, 
  jenisSampahTable 
} from '../db/schema';
import { type TransaksiPengepul, type CreateTransaksiPengepulInput } from '../schema';
import { eq, and, gte, lte, sum } from 'drizzle-orm';
import { SQL } from 'drizzle-orm';

export async function getTransaksiPengepul(): Promise<TransaksiPengepul[]> {
  try {
    const results = await db.select()
      .from(transaksiPengepulTable)
      .innerJoin(pengepulTable, eq(transaksiPengepulTable.pengepul_id, pengepulTable.id))
      .innerJoin(jenisSampahTable, eq(transaksiPengepulTable.jenis_sampah_id, jenisSampahTable.id))
      .execute();

    return results.map(result => ({
      id: result.transaksi_pengepul.id,
      pengepul_id: result.transaksi_pengepul.pengepul_id,
      jenis_sampah_id: result.transaksi_pengepul.jenis_sampah_id,
      berat: parseFloat(result.transaksi_pengepul.berat),
      harga_jual: parseFloat(result.transaksi_pengepul.harga_jual),
      total: parseFloat(result.transaksi_pengepul.total),
      tanggal: result.transaksi_pengepul.tanggal,
      created_at: result.transaksi_pengepul.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch transaksi pengepul:', error);
    throw error;
  }
}

export async function getTransaksiPengepulById(id: number): Promise<TransaksiPengepul | null> {
  try {
    const results = await db.select()
      .from(transaksiPengepulTable)
      .innerJoin(pengepulTable, eq(transaksiPengepulTable.pengepul_id, pengepulTable.id))
      .innerJoin(jenisSampahTable, eq(transaksiPengepulTable.jenis_sampah_id, jenisSampahTable.id))
      .where(eq(transaksiPengepulTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const result = results[0];
    return {
      id: result.transaksi_pengepul.id,
      pengepul_id: result.transaksi_pengepul.pengepul_id,
      jenis_sampah_id: result.transaksi_pengepul.jenis_sampah_id,
      berat: parseFloat(result.transaksi_pengepul.berat),
      harga_jual: parseFloat(result.transaksi_pengepul.harga_jual),
      total: parseFloat(result.transaksi_pengepul.total),
      tanggal: result.transaksi_pengepul.tanggal,
      created_at: result.transaksi_pengepul.created_at
    };
  } catch (error) {
    console.error('Failed to fetch transaksi pengepul by ID:', error);
    throw error;
  }
}

export async function createTransaksiPengepul(input: CreateTransaksiPengepulInput): Promise<TransaksiPengepul> {
  try {
    // Verify pengepul exists
    const pengepulExists = await db.select()
      .from(pengepulTable)
      .where(eq(pengepulTable.id, input.pengepul_id))
      .execute();

    if (pengepulExists.length === 0) {
      throw new Error(`Pengepul with ID ${input.pengepul_id} not found`);
    }

    // Verify jenis sampah exists
    const jenisSampahExists = await db.select()
      .from(jenisSampahTable)
      .where(eq(jenisSampahTable.id, input.jenis_sampah_id))
      .execute();

    if (jenisSampahExists.length === 0) {
      throw new Error(`Jenis sampah with ID ${input.jenis_sampah_id} not found`);
    }

    // Calculate total
    const total = input.berat * input.harga_jual;
    const tanggal = input.tanggal || new Date();

    const result = await db.insert(transaksiPengepulTable)
      .values({
        pengepul_id: input.pengepul_id,
        jenis_sampah_id: input.jenis_sampah_id,
        berat: input.berat.toString(),
        harga_jual: input.harga_jual.toString(),
        total: total.toString(),
        tanggal: tanggal
      })
      .returning()
      .execute();

    const transaction = result[0];
    return {
      id: transaction.id,
      pengepul_id: transaction.pengepul_id,
      jenis_sampah_id: transaction.jenis_sampah_id,
      berat: parseFloat(transaction.berat),
      harga_jual: parseFloat(transaction.harga_jual),
      total: parseFloat(transaction.total),
      tanggal: transaction.tanggal,
      created_at: transaction.created_at
    };
  } catch (error) {
    console.error('Failed to create transaksi pengepul:', error);
    throw error;
  }
}

export async function getTransaksiPengepulByDateRange(start_date: Date, end_date: Date): Promise<TransaksiPengepul[]> {
  try {
    const conditions: SQL<unknown>[] = [
      gte(transaksiPengepulTable.tanggal, start_date),
      lte(transaksiPengepulTable.tanggal, end_date)
    ];

    const results = await db.select()
      .from(transaksiPengepulTable)
      .innerJoin(pengepulTable, eq(transaksiPengepulTable.pengepul_id, pengepulTable.id))
      .innerJoin(jenisSampahTable, eq(transaksiPengepulTable.jenis_sampah_id, jenisSampahTable.id))
      .where(and(...conditions))
      .execute();

    return results.map(result => ({
      id: result.transaksi_pengepul.id,
      pengepul_id: result.transaksi_pengepul.pengepul_id,
      jenis_sampah_id: result.transaksi_pengepul.jenis_sampah_id,
      berat: parseFloat(result.transaksi_pengepul.berat),
      harga_jual: parseFloat(result.transaksi_pengepul.harga_jual),
      total: parseFloat(result.transaksi_pengepul.total),
      tanggal: result.transaksi_pengepul.tanggal,
      created_at: result.transaksi_pengepul.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch transaksi pengepul by date range:', error);
    throw error;
  }
}

export async function getTotalSampahTerkirim(): Promise<number> {
  try {
    const result = await db.select({
      total: sum(transaksiPengepulTable.berat)
    })
    .from(transaksiPengepulTable)
    .execute();

    const totalBerat = result[0]?.total;
    return totalBerat ? parseFloat(totalBerat) : 0;
  } catch (error) {
    console.error('Failed to calculate total sampah terkirim:', error);
    throw error;
  }
}