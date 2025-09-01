import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { nasabahTable, transaksiSetoranTable, petugasTable, jenisSampahTable } from '../db/schema';
import { type CreateNasabahInput, type UpdateNasabahInput } from '../schema';
import { 
  getNasabah, 
  getNasabahById, 
  createNasabah, 
  updateNasabah, 
  deleteNasabah 
} from '../handlers/nasabah';
import { eq } from 'drizzle-orm';

// Test inputs
const testNasabahInput: CreateNasabahInput = {
  kode: 'NSB001',
  nama: 'Test Nasabah',
  nik: '1234567890123456',
  alamat: 'Jl. Test No. 1',
  instansi: 'Test Institution',
  saldo: 50000
};

const testNasabahInput2: CreateNasabahInput = {
  kode: 'NSB002',
  nama: 'Another Nasabah',
  nik: '9876543210987654',
  alamat: 'Jl. Another No. 2',
  instansi: 'Another Institution',
  saldo: 75000
};

const testUpdateInput: UpdateNasabahInput = {
  id: 1, // Will be set to actual ID in tests
  nama: 'Updated Nasabah Name',
  alamat: 'Updated Address',
  saldo: 60000
};

describe('Nasabah Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createNasabah', () => {
    it('should create a nasabah with all fields', async () => {
      const result = await createNasabah(testNasabahInput);

      expect(result.kode).toEqual('NSB001');
      expect(result.nama).toEqual('Test Nasabah');
      expect(result.nik).toEqual('1234567890123456');
      expect(result.alamat).toEqual('Jl. Test No. 1');
      expect(result.instansi).toEqual('Test Institution');
      expect(result.saldo).toEqual(50000);
      expect(typeof result.saldo).toEqual('number');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should create a nasabah with default saldo', async () => {
      const inputWithoutSaldo: CreateNasabahInput = {
        kode: 'NSB003',
        nama: 'Default Saldo Nasabah',
        nik: '1111111111111111',
        alamat: 'Jl. Default No. 3',
        instansi: 'Default Institution',
        saldo: 0
      };

      const result = await createNasabah(inputWithoutSaldo);

      expect(result.saldo).toEqual(0);
      expect(typeof result.saldo).toEqual('number');
    });

    it('should save nasabah to database', async () => {
      const result = await createNasabah(testNasabahInput);

      const savedNasabah = await db.select()
        .from(nasabahTable)
        .where(eq(nasabahTable.id, result.id))
        .execute();

      expect(savedNasabah).toHaveLength(1);
      expect(savedNasabah[0].kode).toEqual('NSB001');
      expect(savedNasabah[0].nama).toEqual('Test Nasabah');
      expect(parseFloat(savedNasabah[0].saldo)).toEqual(50000);
    });

    it('should throw error for duplicate kode', async () => {
      await createNasabah(testNasabahInput);

      await expect(createNasabah(testNasabahInput)).rejects.toThrow();
    });
  });

  describe('getNasabah', () => {
    it('should return empty array when no nasabah exist', async () => {
      const result = await getNasabah();

      expect(result).toEqual([]);
    });

    it('should return all nasabah', async () => {
      await createNasabah(testNasabahInput);
      await createNasabah(testNasabahInput2);

      const result = await getNasabah();

      expect(result).toHaveLength(2);
      expect(result[0].kode).toEqual('NSB001');
      expect(result[0].saldo).toEqual(50000);
      expect(typeof result[0].saldo).toEqual('number');
      expect(result[1].kode).toEqual('NSB002');
      expect(result[1].saldo).toEqual(75000);
      expect(typeof result[1].saldo).toEqual('number');
    });

    it('should return nasabah with correct numeric conversion', async () => {
      await createNasabah(testNasabahInput);

      const result = await getNasabah();

      expect(result).toHaveLength(1);
      expect(typeof result[0].saldo).toEqual('number');
      expect(result[0].saldo).toEqual(50000);
    });
  });

  describe('getNasabahById', () => {
    it('should return null for non-existent ID', async () => {
      const result = await getNasabahById(999);

      expect(result).toBeNull();
    });

    it('should return nasabah by ID', async () => {
      const created = await createNasabah(testNasabahInput);

      const result = await getNasabahById(created.id);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(created.id);
      expect(result!.kode).toEqual('NSB001');
      expect(result!.nama).toEqual('Test Nasabah');
      expect(result!.saldo).toEqual(50000);
      expect(typeof result!.saldo).toEqual('number');
    });
  });

  describe('updateNasabah', () => {
    it('should update nasabah fields', async () => {
      const created = await createNasabah(testNasabahInput);

      const updateData: UpdateNasabahInput = {
        id: created.id,
        nama: 'Updated Nasabah Name',
        alamat: 'Updated Address',
        saldo: 60000
      };

      const result = await updateNasabah(updateData);

      expect(result.id).toEqual(created.id);
      expect(result.nama).toEqual('Updated Nasabah Name');
      expect(result.alamat).toEqual('Updated Address');
      expect(result.saldo).toEqual(60000);
      expect(typeof result.saldo).toEqual('number');
      expect(result.kode).toEqual('NSB001'); // Unchanged fields should remain
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should update only provided fields', async () => {
      const created = await createNasabah(testNasabahInput);

      const updateData: UpdateNasabahInput = {
        id: created.id,
        nama: 'Only Name Updated'
      };

      const result = await updateNasabah(updateData);

      expect(result.nama).toEqual('Only Name Updated');
      expect(result.kode).toEqual('NSB001'); // Should remain unchanged
      expect(result.alamat).toEqual('Jl. Test No. 1'); // Should remain unchanged
      expect(result.saldo).toEqual(50000); // Should remain unchanged
    });

    it('should update nasabah in database', async () => {
      const created = await createNasabah(testNasabahInput);

      const updateData: UpdateNasabahInput = {
        id: created.id,
        nama: 'Database Updated Name',
        saldo: 80000
      };

      await updateNasabah(updateData);

      const saved = await db.select()
        .from(nasabahTable)
        .where(eq(nasabahTable.id, created.id))
        .execute();

      expect(saved).toHaveLength(1);
      expect(saved[0].nama).toEqual('Database Updated Name');
      expect(parseFloat(saved[0].saldo)).toEqual(80000);
    });

    it('should throw error for non-existent nasabah', async () => {
      const updateData: UpdateNasabahInput = {
        id: 999,
        nama: 'Should Not Work'
      };

      await expect(updateNasabah(updateData)).rejects.toThrow(/not found/i);
    });

    it('should throw error for duplicate kode', async () => {
      const first = await createNasabah(testNasabahInput);
      const second = await createNasabah(testNasabahInput2);

      const updateData: UpdateNasabahInput = {
        id: second.id,
        kode: 'NSB001' // This kode already exists for first nasabah
      };

      await expect(updateNasabah(updateData)).rejects.toThrow();
    });
  });

  describe('deleteNasabah', () => {
    it('should delete nasabah successfully', async () => {
      const created = await createNasabah(testNasabahInput);

      const result = await deleteNasabah(created.id);

      expect(result.success).toBe(true);
      expect(result.message).toEqual('Nasabah deleted successfully');

      // Verify deletion from database
      const deleted = await getNasabahById(created.id);
      expect(deleted).toBeNull();
    });

    it('should return false for non-existent nasabah', async () => {
      const result = await deleteNasabah(999);

      expect(result.success).toBe(false);
      expect(result.message).toEqual('Nasabah not found');
    });

    it('should prevent deletion when nasabah has transactions', async () => {
      // First create necessary prerequisite data
      const nasabah = await createNasabah(testNasabahInput);
      
      // Create petugas
      const petugas = await db.insert(petugasTable)
        .values({
          kode: 'PTG001',
          nama: 'Test Petugas',
          nik: '1111111111111111',
          alamat: 'Jl. Petugas No. 1',
          instansi: 'Test Institution'
        })
        .returning()
        .execute();

      // Create jenis sampah
      const jenisSampah = await db.insert(jenisSampahTable)
        .values({
          kode: 'JS001',
          nama: 'Test Sampah',
          harga_beli: '1000',
          harga_jual: '1200'
        })
        .returning()
        .execute();

      // Create a transaction
      await db.insert(transaksiSetoranTable)
        .values({
          nasabah_id: nasabah.id,
          petugas_id: petugas[0].id,
          jenis_sampah_id: jenisSampah[0].id,
          berat: '5.0',
          nilai: '5000',
          tanggal: new Date()
        })
        .execute();

      const result = await deleteNasabah(nasabah.id);

      expect(result.success).toBe(false);
      expect(result.message).toMatch(/existing transactions/i);

      // Verify nasabah still exists
      const stillExists = await getNasabahById(nasabah.id);
      expect(stillExists).not.toBeNull();
    });
  });
});