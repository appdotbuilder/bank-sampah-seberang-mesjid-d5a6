import { db } from '../db';
import { petugasTable, transaksiSetoranTable, transaksiTarikTable } from '../db/schema';
import { type Petugas, type CreatePetugasInput } from '../schema';
import { eq, or } from 'drizzle-orm';

export async function getPetugas(): Promise<Petugas[]> {
  try {
    const results = await db.select()
      .from(petugasTable)
      .execute();

    return results.map(petugas => ({
      ...petugas,
      // No numeric conversions needed for petugas table
    }));
  } catch (error) {
    console.error('Failed to fetch petugas:', error);
    throw error;
  }
}

export async function getPetugasById(id: number): Promise<Petugas | null> {
  try {
    const results = await db.select()
      .from(petugasTable)
      .where(eq(petugasTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const petugas = results[0];
    return {
      ...petugas,
      // No numeric conversions needed for petugas table
    };
  } catch (error) {
    console.error('Failed to fetch petugas by ID:', error);
    throw error;
  }
}

export async function createPetugas(input: CreatePetugasInput): Promise<Petugas> {
  try {
    // Check if kode is unique
    const existingPetugas = await db.select()
      .from(petugasTable)
      .where(eq(petugasTable.kode, input.kode))
      .execute();

    if (existingPetugas.length > 0) {
      throw new Error(`Petugas with kode '${input.kode}' already exists`);
    }

    // Insert new petugas record
    const result = await db.insert(petugasTable)
      .values({
        kode: input.kode,
        nama: input.nama,
        nik: input.nik,
        alamat: input.alamat,
        instansi: input.instansi
      })
      .returning()
      .execute();

    const petugas = result[0];
    return {
      ...petugas,
      // No numeric conversions needed for petugas table
    };
  } catch (error) {
    console.error('Petugas creation failed:', error);
    throw error;
  }
}

export async function updatePetugas(input: { id: number; kode?: string; nama?: string; nik?: string; alamat?: string; instansi?: string }): Promise<Petugas> {
  try {
    // Check if petugas exists
    const existingPetugas = await db.select()
      .from(petugasTable)
      .where(eq(petugasTable.id, input.id))
      .execute();

    if (existingPetugas.length === 0) {
      throw new Error(`Petugas with ID ${input.id} not found`);
    }

    // Check kode uniqueness if it's being updated
    if (input.kode) {
      const duplicateKode = await db.select()
        .from(petugasTable)
        .where(
          eq(petugasTable.kode, input.kode)
        )
        .execute();

      // If a petugas with this kode exists and it's not the same petugas we're updating
      if (duplicateKode.length > 0 && duplicateKode[0].id !== input.id) {
        throw new Error(`Petugas with kode '${input.kode}' already exists`);
      }
    }

    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.kode !== undefined) updateData.kode = input.kode;
    if (input.nama !== undefined) updateData.nama = input.nama;
    if (input.nik !== undefined) updateData.nik = input.nik;
    if (input.alamat !== undefined) updateData.alamat = input.alamat;
    if (input.instansi !== undefined) updateData.instansi = input.instansi;

    // Update petugas record
    const result = await db.update(petugasTable)
      .set(updateData)
      .where(eq(petugasTable.id, input.id))
      .returning()
      .execute();

    const petugas = result[0];
    return {
      ...petugas,
      // No numeric conversions needed for petugas table
    };
  } catch (error) {
    console.error('Petugas update failed:', error);
    throw error;
  }
}

export async function deletePetugas(id: number): Promise<{ success: boolean; message: string }> {
  try {
    // Check if petugas exists
    const existingPetugas = await db.select()
      .from(petugasTable)
      .where(eq(petugasTable.id, id))
      .execute();

    if (existingPetugas.length === 0) {
      throw new Error(`Petugas with ID ${id} not found`);
    }

    // Check for existing transactions that reference this petugas
    const setoranTransactions = await db.select()
      .from(transaksiSetoranTable)
      .where(eq(transaksiSetoranTable.petugas_id, id))
      .execute();

    const tarikTransactions = await db.select()
      .from(transaksiTarikTable)
      .where(eq(transaksiTarikTable.petugas_id, id))
      .execute();

    if (setoranTransactions.length > 0 || tarikTransactions.length > 0) {
      throw new Error('Cannot delete petugas with existing transactions');
    }

    // Delete petugas record
    await db.delete(petugasTable)
      .where(eq(petugasTable.id, id))
      .execute();

    return {
      success: true,
      message: 'Petugas deleted successfully'
    };
  } catch (error) {
    console.error('Petugas deletion failed:', error);
    throw error;
  }
}