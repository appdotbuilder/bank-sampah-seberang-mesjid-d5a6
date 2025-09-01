import { db } from '../db';
import { nasabahTable, transaksiSetoranTable, transaksiTarikTable } from '../db/schema';
import { type Nasabah, type CreateNasabahInput, type UpdateNasabahInput } from '../schema';
import { eq, count } from 'drizzle-orm';

export async function getNasabah(): Promise<Nasabah[]> {
  try {
    const results = await db.select()
      .from(nasabahTable)
      .execute();

    return results.map(nasabah => ({
      ...nasabah,
      saldo: parseFloat(nasabah.saldo) // Convert numeric string to number
    }));
  } catch (error) {
    console.error('Failed to get nasabah:', error);
    throw error;
  }
}

export async function getNasabahById(id: number): Promise<Nasabah | null> {
  try {
    const results = await db.select()
      .from(nasabahTable)
      .where(eq(nasabahTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const nasabah = results[0];
    return {
      ...nasabah,
      saldo: parseFloat(nasabah.saldo) // Convert numeric string to number
    };
  } catch (error) {
    console.error('Failed to get nasabah by ID:', error);
    throw error;
  }
}

export async function createNasabah(input: CreateNasabahInput): Promise<Nasabah> {
  try {
    const result = await db.insert(nasabahTable)
      .values({
        kode: input.kode,
        nama: input.nama,
        nik: input.nik,
        alamat: input.alamat,
        instansi: input.instansi,
        saldo: input.saldo.toString() // Convert number to string for numeric column
      })
      .returning()
      .execute();

    const nasabah = result[0];
    return {
      ...nasabah,
      saldo: parseFloat(nasabah.saldo) // Convert numeric string back to number
    };
  } catch (error) {
    console.error('Failed to create nasabah:', error);
    throw error;
  }
}

export async function updateNasabah(input: UpdateNasabahInput): Promise<Nasabah> {
  try {
    // Build the update values object, only including provided fields
    const updateValues: any = {
      updated_at: new Date() // Set timestamp as Date object
    };
    
    if (input.kode !== undefined) updateValues.kode = input.kode;
    if (input.nama !== undefined) updateValues.nama = input.nama;
    if (input.nik !== undefined) updateValues.nik = input.nik;
    if (input.alamat !== undefined) updateValues.alamat = input.alamat;
    if (input.instansi !== undefined) updateValues.instansi = input.instansi;
    if (input.saldo !== undefined) updateValues.saldo = input.saldo.toString();

    const result = await db.update(nasabahTable)
      .set(updateValues)
      .where(eq(nasabahTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Nasabah with ID ${input.id} not found`);
    }

    const nasabah = result[0];
    return {
      ...nasabah,
      saldo: parseFloat(nasabah.saldo) // Convert numeric string back to number
    };
  } catch (error) {
    console.error('Failed to update nasabah:', error);
    throw error;
  }
}

export async function deleteNasabah(id: number): Promise<{ success: boolean; message: string }> {
  try {
    // Check if nasabah exists
    const existingNasabah = await getNasabahById(id);
    if (!existingNasabah) {
      return {
        success: false,
        message: 'Nasabah not found'
      };
    }

    // Check for related transactions (setoran)
    const setoranCount = await db.select({ count: count() })
      .from(transaksiSetoranTable)
      .where(eq(transaksiSetoranTable.nasabah_id, id))
      .execute();

    // Check for related transactions (tarik)
    const tarikCount = await db.select({ count: count() })
      .from(transaksiTarikTable)
      .where(eq(transaksiTarikTable.nasabah_id, id))
      .execute();

    const totalTransactions = setoranCount[0].count + tarikCount[0].count;
    
    if (totalTransactions > 0) {
      return {
        success: false,
        message: 'Cannot delete nasabah: has existing transactions'
      };
    }

    // Delete the nasabah
    await db.delete(nasabahTable)
      .where(eq(nasabahTable.id, id))
      .execute();

    return {
      success: true,
      message: 'Nasabah deleted successfully'
    };
  } catch (error) {
    console.error('Failed to delete nasabah:', error);
    throw error;
  }
}