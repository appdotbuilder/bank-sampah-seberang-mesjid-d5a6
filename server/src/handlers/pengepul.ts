import { db } from '../db';
import { pengepulTable, transaksiPengepulTable } from '../db/schema';
import { type Pengepul, type CreatePengepulInput } from '../schema';
import { eq } from 'drizzle-orm';

export async function getPengepul(): Promise<Pengepul[]> {
  try {
    const results = await db.select()
      .from(pengepulTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch pengepul:', error);
    throw error;
  }
}

export async function getPengepulById(id: number): Promise<Pengepul | null> {
  try {
    const results = await db.select()
      .from(pengepulTable)
      .where(eq(pengepulTable.id, id))
      .execute();

    return results[0] || null;
  } catch (error) {
    console.error('Failed to fetch pengepul by ID:', error);
    throw error;
  }
}

export async function createPengepul(input: CreatePengepulInput): Promise<Pengepul> {
  try {
    const results = await db.insert(pengepulTable)
      .values({
        kode: input.kode,
        nama: input.nama,
        alamat: input.alamat
      })
      .returning()
      .execute();

    return results[0];
  } catch (error) {
    console.error('Failed to create pengepul:', error);
    throw error;
  }
}

export async function updatePengepul(input: { id: number; kode?: string; nama?: string; alamat?: string }): Promise<Pengepul> {
  try {
    // Verify pengepul exists
    const existingPengepul = await getPengepulById(input.id);
    if (!existingPengepul) {
      throw new Error('Pengepul not found');
    }

    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.kode !== undefined) updateData.kode = input.kode;
    if (input.nama !== undefined) updateData.nama = input.nama;
    if (input.alamat !== undefined) updateData.alamat = input.alamat;

    const results = await db.update(pengepulTable)
      .set(updateData)
      .where(eq(pengepulTable.id, input.id))
      .returning()
      .execute();

    return results[0];
  } catch (error) {
    console.error('Failed to update pengepul:', error);
    throw error;
  }
}

export async function deletePengepul(id: number): Promise<{ success: boolean; message: string }> {
  try {
    // Check if pengepul exists
    const existingPengepul = await getPengepulById(id);
    if (!existingPengepul) {
      throw new Error('Pengepul not found');
    }

    // Check for existing transactions that reference this pengepul
    const existingTransactions = await db.select()
      .from(transaksiPengepulTable)
      .where(eq(transaksiPengepulTable.pengepul_id, id))
      .execute();

    if (existingTransactions.length > 0) {
      return {
        success: false,
        message: 'Cannot delete pengepul with existing transactions'
      };
    }

    // Proceed with deletion
    await db.delete(pengepulTable)
      .where(eq(pengepulTable.id, id))
      .execute();

    return {
      success: true,
      message: 'Pengepul deleted successfully'
    };
  } catch (error) {
    console.error('Failed to delete pengepul:', error);
    throw error;
  }
}