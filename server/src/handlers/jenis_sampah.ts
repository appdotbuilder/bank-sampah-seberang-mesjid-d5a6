import { db } from '../db';
import { jenisSampahTable, transaksiSetoranTable, transaksiPengepulTable } from '../db/schema';
import { type JenisSampah, type CreateJenisSampahInput, type UpdateJenisSampahInput } from '../schema';
import { eq, SQL } from 'drizzle-orm';

export async function getJenisSampah(): Promise<JenisSampah[]> {
  try {
    const results = await db.select()
      .from(jenisSampahTable)
      .execute();

    return results.map(jenisSampah => ({
      ...jenisSampah,
      harga_beli: parseFloat(jenisSampah.harga_beli),
      harga_jual: parseFloat(jenisSampah.harga_jual)
    }));
  } catch (error) {
    console.error('Failed to fetch jenis sampah:', error);
    throw error;
  }
}

export async function getJenisSampahById(id: number): Promise<JenisSampah | null> {
  try {
    const results = await db.select()
      .from(jenisSampahTable)
      .where(eq(jenisSampahTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const jenisSampah = results[0];
    return {
      ...jenisSampah,
      harga_beli: parseFloat(jenisSampah.harga_beli),
      harga_jual: parseFloat(jenisSampah.harga_jual)
    };
  } catch (error) {
    console.error('Failed to fetch jenis sampah by ID:', error);
    throw error;
  }
}

export async function createJenisSampah(input: CreateJenisSampahInput): Promise<JenisSampah> {
  try {
    // Validate profitability (harga_jual should be greater than harga_beli)
    if (input.harga_jual <= input.harga_beli) {
      throw new Error('Harga jual must be greater than harga beli for profitability');
    }

    const result = await db.insert(jenisSampahTable)
      .values({
        kode: input.kode,
        nama: input.nama,
        harga_beli: input.harga_beli.toString(),
        harga_jual: input.harga_jual.toString()
      })
      .returning()
      .execute();

    const jenisSampah = result[0];
    return {
      ...jenisSampah,
      harga_beli: parseFloat(jenisSampah.harga_beli),
      harga_jual: parseFloat(jenisSampah.harga_jual)
    };
  } catch (error) {
    console.error('Jenis sampah creation failed:', error);
    throw error;
  }
}

export async function updateJenisSampah(input: UpdateJenisSampahInput): Promise<JenisSampah> {
  try {
    // Check if record exists
    const existingRecord = await getJenisSampahById(input.id);
    if (!existingRecord) {
      throw new Error('Jenis sampah not found');
    }

    // Build update object with only provided fields
    const updateData: Partial<{
      kode: string;
      nama: string;
      harga_beli: string;
      harga_jual: string;
      updated_at: Date;
    }> = {
      updated_at: new Date()
    };

    if (input.kode !== undefined) {
      updateData.kode = input.kode;
    }
    if (input.nama !== undefined) {
      updateData.nama = input.nama;
    }
    if (input.harga_beli !== undefined) {
      updateData.harga_beli = input.harga_beli.toString();
    }
    if (input.harga_jual !== undefined) {
      updateData.harga_jual = input.harga_jual.toString();
    }

    // Validate profitability if both prices are being updated or provided
    const finalHargaBeli = input.harga_beli !== undefined ? input.harga_beli : existingRecord.harga_beli;
    const finalHargaJual = input.harga_jual !== undefined ? input.harga_jual : existingRecord.harga_jual;
    
    if (finalHargaJual <= finalHargaBeli) {
      throw new Error('Harga jual must be greater than harga beli for profitability');
    }

    const result = await db.update(jenisSampahTable)
      .set(updateData)
      .where(eq(jenisSampahTable.id, input.id))
      .returning()
      .execute();

    const jenisSampah = result[0];
    return {
      ...jenisSampah,
      harga_beli: parseFloat(jenisSampah.harga_beli),
      harga_jual: parseFloat(jenisSampah.harga_jual)
    };
  } catch (error) {
    console.error('Jenis sampah update failed:', error);
    throw error;
  }
}

export async function deleteJenisSampah(id: number): Promise<{ success: boolean; message: string }> {
  try {
    // Check if jenis sampah exists
    const existingRecord = await getJenisSampahById(id);
    if (!existingRecord) {
      return {
        success: false,
        message: 'Jenis sampah not found'
      };
    }

    // Check for foreign key constraints - transaksi setoran
    const setoranTransactions = await db.select()
      .from(transaksiSetoranTable)
      .where(eq(transaksiSetoranTable.jenis_sampah_id, id))
      .limit(1)
      .execute();

    if (setoranTransactions.length > 0) {
      return {
        success: false,
        message: 'Cannot delete jenis sampah: it is referenced in transaction setoran records'
      };
    }

    // Check for foreign key constraints - transaksi pengepul
    const pengepulTransactions = await db.select()
      .from(transaksiPengepulTable)
      .where(eq(transaksiPengepulTable.jenis_sampah_id, id))
      .limit(1)
      .execute();

    if (pengepulTransactions.length > 0) {
      return {
        success: false,
        message: 'Cannot delete jenis sampah: it is referenced in transaction pengepul records'
      };
    }

    // Safe to delete
    await db.delete(jenisSampahTable)
      .where(eq(jenisSampahTable.id, id))
      .execute();

    return {
      success: true,
      message: 'Jenis sampah deleted successfully'
    };
  } catch (error) {
    console.error('Jenis sampah deletion failed:', error);
    throw error;
  }
}