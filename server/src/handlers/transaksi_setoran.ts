import { db } from '../db';
import { 
  transaksiSetoranTable, 
  nasabahTable, 
  petugasTable, 
  jenisSampahTable 
} from '../db/schema';
import { type TransaksiSetoran, type CreateTransaksiSetoranInput } from '../schema';
import { eq, and, gte, lte, SQL } from 'drizzle-orm';

export async function getTransaksiSetoran(): Promise<TransaksiSetoran[]> {
  try {
    const results = await db.select()
      .from(transaksiSetoranTable)
      .innerJoin(nasabahTable, eq(transaksiSetoranTable.nasabah_id, nasabahTable.id))
      .innerJoin(petugasTable, eq(transaksiSetoranTable.petugas_id, petugasTable.id))
      .innerJoin(jenisSampahTable, eq(transaksiSetoranTable.jenis_sampah_id, jenisSampahTable.id))
      .execute();

    return results.map(result => ({
      id: result.transaksi_setoran.id,
      nasabah_id: result.transaksi_setoran.nasabah_id,
      petugas_id: result.transaksi_setoran.petugas_id,
      jenis_sampah_id: result.transaksi_setoran.jenis_sampah_id,
      berat: parseFloat(result.transaksi_setoran.berat),
      nilai: parseFloat(result.transaksi_setoran.nilai),
      tanggal: result.transaksi_setoran.tanggal,
      created_at: result.transaksi_setoran.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch transaksi setoran:', error);
    throw error;
  }
}

export async function getTransaksiSetoranById(id: number): Promise<TransaksiSetoran | null> {
  try {
    const results = await db.select()
      .from(transaksiSetoranTable)
      .innerJoin(nasabahTable, eq(transaksiSetoranTable.nasabah_id, nasabahTable.id))
      .innerJoin(petugasTable, eq(transaksiSetoranTable.petugas_id, petugasTable.id))
      .innerJoin(jenisSampahTable, eq(transaksiSetoranTable.jenis_sampah_id, jenisSampahTable.id))
      .where(eq(transaksiSetoranTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const result = results[0];
    return {
      id: result.transaksi_setoran.id,
      nasabah_id: result.transaksi_setoran.nasabah_id,
      petugas_id: result.transaksi_setoran.petugas_id,
      jenis_sampah_id: result.transaksi_setoran.jenis_sampah_id,
      berat: parseFloat(result.transaksi_setoran.berat),
      nilai: parseFloat(result.transaksi_setoran.nilai),
      tanggal: result.transaksi_setoran.tanggal,
      created_at: result.transaksi_setoran.created_at
    };
  } catch (error) {
    console.error('Failed to fetch transaksi setoran by id:', error);
    throw error;
  }
}

export async function createTransaksiSetoran(input: CreateTransaksiSetoranInput): Promise<TransaksiSetoran> {
  try {
    // Start a transaction for data consistency
    return await db.transaction(async (tx) => {
      // First, verify that the referenced entities exist
      const [nasabah] = await tx.select()
        .from(nasabahTable)
        .where(eq(nasabahTable.id, input.nasabah_id))
        .execute();

      if (!nasabah) {
        throw new Error(`Nasabah with id ${input.nasabah_id} not found`);
      }

      const [petugas] = await tx.select()
        .from(petugasTable)
        .where(eq(petugasTable.id, input.petugas_id))
        .execute();

      if (!petugas) {
        throw new Error(`Petugas with id ${input.petugas_id} not found`);
      }

      const [jenisSampah] = await tx.select()
        .from(jenisSampahTable)
        .where(eq(jenisSampahTable.id, input.jenis_sampah_id))
        .execute();

      if (!jenisSampah) {
        throw new Error(`Jenis sampah with id ${input.jenis_sampah_id} not found`);
      }

      // Calculate nilai = berat × harga_beli
      const hargaBeli = parseFloat(jenisSampah.harga_beli);
      const nilai = input.berat * hargaBeli;
      const tanggal = input.tanggal || new Date();

      // Insert transaksi setoran
      const [transaksiResult] = await tx.insert(transaksiSetoranTable)
        .values({
          nasabah_id: input.nasabah_id,
          petugas_id: input.petugas_id,
          jenis_sampah_id: input.jenis_sampah_id,
          berat: input.berat.toString(),
          nilai: nilai.toString(),
          tanggal: tanggal
        })
        .returning()
        .execute();

      // Update nasabah saldo (add nilai)
      const currentSaldo = parseFloat(nasabah.saldo);
      const newSaldo = currentSaldo + nilai;

      await tx.update(nasabahTable)
        .set({ 
          saldo: newSaldo.toString(),
          updated_at: new Date()
        })
        .where(eq(nasabahTable.id, input.nasabah_id))
        .execute();

      return {
        id: transaksiResult.id,
        nasabah_id: transaksiResult.nasabah_id,
        petugas_id: transaksiResult.petugas_id,
        jenis_sampah_id: transaksiResult.jenis_sampah_id,
        berat: parseFloat(transaksiResult.berat),
        nilai: parseFloat(transaksiResult.nilai),
        tanggal: transaksiResult.tanggal,
        created_at: transaksiResult.created_at
      };
    });
  } catch (error) {
    console.error('Failed to create transaksi setoran:', error);
    throw error;
  }
}

export async function getTransaksiSetoranByNasabah(nasabah_id: number): Promise<TransaksiSetoran[]> {
  try {
    const results = await db.select()
      .from(transaksiSetoranTable)
      .innerJoin(nasabahTable, eq(transaksiSetoranTable.nasabah_id, nasabahTable.id))
      .innerJoin(petugasTable, eq(transaksiSetoranTable.petugas_id, petugasTable.id))
      .innerJoin(jenisSampahTable, eq(transaksiSetoranTable.jenis_sampah_id, jenisSampahTable.id))
      .where(eq(transaksiSetoranTable.nasabah_id, nasabah_id))
      .execute();

    return results.map(result => ({
      id: result.transaksi_setoran.id,
      nasabah_id: result.transaksi_setoran.nasabah_id,
      petugas_id: result.transaksi_setoran.petugas_id,
      jenis_sampah_id: result.transaksi_setoran.jenis_sampah_id,
      berat: parseFloat(result.transaksi_setoran.berat),
      nilai: parseFloat(result.transaksi_setoran.nilai),
      tanggal: result.transaksi_setoran.tanggal,
      created_at: result.transaksi_setoran.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch transaksi setoran by nasabah:', error);
    throw error;
  }
}

export async function getTransaksiSetoranByDateRange(start_date: Date, end_date: Date): Promise<TransaksiSetoran[]> {
  try {
    const conditions: SQL<unknown>[] = [];
    
    conditions.push(gte(transaksiSetoranTable.tanggal, start_date));
    conditions.push(lte(transaksiSetoranTable.tanggal, end_date));

    const results = await db.select()
      .from(transaksiSetoranTable)
      .innerJoin(nasabahTable, eq(transaksiSetoranTable.nasabah_id, nasabahTable.id))
      .innerJoin(petugasTable, eq(transaksiSetoranTable.petugas_id, petugasTable.id))
      .innerJoin(jenisSampahTable, eq(transaksiSetoranTable.jenis_sampah_id, jenisSampahTable.id))
      .where(and(...conditions))
      .execute();

    return results.map(result => ({
      id: result.transaksi_setoran.id,
      nasabah_id: result.transaksi_setoran.nasabah_id,
      petugas_id: result.transaksi_setoran.petugas_id,
      jenis_sampah_id: result.transaksi_setoran.jenis_sampah_id,
      berat: parseFloat(result.transaksi_setoran.berat),
      nilai: parseFloat(result.transaksi_setoran.nilai),
      tanggal: result.transaksi_setoran.tanggal,
      created_at: result.transaksi_setoran.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch transaksi setoran by date range:', error);
    throw error;
  }
}