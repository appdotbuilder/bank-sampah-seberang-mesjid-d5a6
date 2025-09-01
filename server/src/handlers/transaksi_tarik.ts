import { db } from '../db';
import { 
  transaksiTarikTable, 
  nasabahTable, 
  petugasTable 
} from '../db/schema';
import { type TransaksiTarik, type CreateTransaksiTarikInput } from '../schema';
import { eq, desc, between, gte, lte, and } from 'drizzle-orm';

export async function getTransaksiTarik(): Promise<TransaksiTarik[]> {
  try {
    const results = await db.select()
      .from(transaksiTarikTable)
      .innerJoin(nasabahTable, eq(transaksiTarikTable.nasabah_id, nasabahTable.id))
      .innerJoin(petugasTable, eq(transaksiTarikTable.petugas_id, petugasTable.id))
      .orderBy(desc(transaksiTarikTable.created_at))
      .execute();

    return results.map(result => ({
      ...result.transaksi_tarik,
      jumlah: parseFloat(result.transaksi_tarik.jumlah)
    }));
  } catch (error) {
    console.error('Failed to fetch transaksi tarik:', error);
    throw error;
  }
}

export async function getTransaksiTarikById(id: number): Promise<TransaksiTarik | null> {
  try {
    const results = await db.select()
      .from(transaksiTarikTable)
      .innerJoin(nasabahTable, eq(transaksiTarikTable.nasabah_id, nasabahTable.id))
      .innerJoin(petugasTable, eq(transaksiTarikTable.petugas_id, petugasTable.id))
      .where(eq(transaksiTarikTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const result = results[0];
    return {
      ...result.transaksi_tarik,
      jumlah: parseFloat(result.transaksi_tarik.jumlah)
    };
  } catch (error) {
    console.error('Failed to fetch transaksi tarik by ID:', error);
    throw error;
  }
}

export async function createTransaksiTarik(input: CreateTransaksiTarikInput): Promise<TransaksiTarik> {
  try {
    // Start a transaction for data consistency
    const result = await db.transaction(async (tx) => {
      // 1. Verify nasabah exists and has sufficient saldo
      const nasabahResults = await tx.select()
        .from(nasabahTable)
        .where(eq(nasabahTable.id, input.nasabah_id))
        .execute();

      if (nasabahResults.length === 0) {
        throw new Error('Nasabah not found');
      }

      const nasabah = nasabahResults[0];
      const currentSaldo = parseFloat(nasabah.saldo);

      if (currentSaldo < input.jumlah) {
        throw new Error('Insufficient saldo');
      }

      // 2. Verify petugas exists
      const petugasResults = await tx.select()
        .from(petugasTable)
        .where(eq(petugasTable.id, input.petugas_id))
        .execute();

      if (petugasResults.length === 0) {
        throw new Error('Petugas not found');
      }

      // 3. Create transaksi tarik record
      const transaksiResults = await tx.insert(transaksiTarikTable)
        .values({
          nasabah_id: input.nasabah_id,
          petugas_id: input.petugas_id,
          jumlah: input.jumlah.toString(),
          tanggal: input.tanggal || new Date()
        })
        .returning()
        .execute();

      // 4. Update nasabah saldo
      const newSaldo = currentSaldo - input.jumlah;
      await tx.update(nasabahTable)
        .set({ 
          saldo: newSaldo.toString(),
          updated_at: new Date()
        })
        .where(eq(nasabahTable.id, input.nasabah_id))
        .execute();

      return transaksiResults[0];
    });

    return {
      ...result,
      jumlah: parseFloat(result.jumlah)
    };
  } catch (error) {
    console.error('Failed to create transaksi tarik:', error);
    throw error;
  }
}

export async function getTransaksiTarikByNasabah(nasabah_id: number): Promise<TransaksiTarik[]> {
  try {
    const results = await db.select()
      .from(transaksiTarikTable)
      .innerJoin(petugasTable, eq(transaksiTarikTable.petugas_id, petugasTable.id))
      .where(eq(transaksiTarikTable.nasabah_id, nasabah_id))
      .orderBy(desc(transaksiTarikTable.created_at))
      .execute();

    return results.map(result => ({
      ...result.transaksi_tarik,
      jumlah: parseFloat(result.transaksi_tarik.jumlah)
    }));
  } catch (error) {
    console.error('Failed to fetch transaksi tarik by nasabah:', error);
    throw error;
  }
}

export async function getTransaksiTarikByDateRange(start_date: Date, end_date: Date): Promise<TransaksiTarik[]> {
  try {
    const results = await db.select()
      .from(transaksiTarikTable)
      .innerJoin(nasabahTable, eq(transaksiTarikTable.nasabah_id, nasabahTable.id))
      .innerJoin(petugasTable, eq(transaksiTarikTable.petugas_id, petugasTable.id))
      .where(
        and(
          gte(transaksiTarikTable.tanggal, start_date),
          lte(transaksiTarikTable.tanggal, end_date)
        )
      )
      .orderBy(desc(transaksiTarikTable.tanggal))
      .execute();

    return results.map(result => ({
      ...result.transaksi_tarik,
      jumlah: parseFloat(result.transaksi_tarik.jumlah)
    }));
  } catch (error) {
    console.error('Failed to fetch transaksi tarik by date range:', error);
    throw error;
  }
}

export async function getRecentTransaksiTarik(limit: number = 10): Promise<TransaksiTarik[]> {
  try {
    const results = await db.select()
      .from(transaksiTarikTable)
      .innerJoin(nasabahTable, eq(transaksiTarikTable.nasabah_id, nasabahTable.id))
      .innerJoin(petugasTable, eq(transaksiTarikTable.petugas_id, petugasTable.id))
      .orderBy(desc(transaksiTarikTable.created_at))
      .limit(limit)
      .execute();

    return results.map(result => ({
      ...result.transaksi_tarik,
      jumlah: parseFloat(result.transaksi_tarik.jumlah)
    }));
  } catch (error) {
    console.error('Failed to fetch recent transaksi tarik:', error);
    throw error;
  }
}