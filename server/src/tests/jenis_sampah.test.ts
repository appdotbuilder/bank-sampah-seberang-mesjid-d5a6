import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { jenisSampahTable, nasabahTable, petugasTable, transaksiSetoranTable, pengepulTable, transaksiPengepulTable } from '../db/schema';
import { type CreateJenisSampahInput, type UpdateJenisSampahInput } from '../schema';
import { 
  getJenisSampah, 
  getJenisSampahById, 
  createJenisSampah, 
  updateJenisSampah, 
  deleteJenisSampah 
} from '../handlers/jenis_sampah';
import { eq } from 'drizzle-orm';

// Test input data
const testJenisSampahInput: CreateJenisSampahInput = {
  kode: 'JS001',
  nama: 'Plastik Botol',
  harga_beli: 2000,
  harga_jual: 3000
};

const testJenisSampahInput2: CreateJenisSampahInput = {
  kode: 'JS002',
  nama: 'Kertas Bekas',
  harga_beli: 1500,
  harga_jual: 2200
};

describe('jenis_sampah handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('getJenisSampah', () => {
    it('should return empty array when no jenis sampah exist', async () => {
      const result = await getJenisSampah();
      expect(result).toEqual([]);
    });

    it('should return all jenis sampah with correct numeric conversions', async () => {
      // Create test data
      await createJenisSampah(testJenisSampahInput);
      await createJenisSampah(testJenisSampahInput2);

      const result = await getJenisSampah();

      expect(result).toHaveLength(2);
      expect(result[0].kode).toBe('JS001');
      expect(result[0].nama).toBe('Plastik Botol');
      expect(result[0].harga_beli).toBe(2000);
      expect(result[0].harga_jual).toBe(3000);
      expect(typeof result[0].harga_beli).toBe('number');
      expect(typeof result[0].harga_jual).toBe('number');
      expect(result[0].id).toBeDefined();
      expect(result[0].created_at).toBeInstanceOf(Date);
      expect(result[0].updated_at).toBeInstanceOf(Date);
    });
  });

  describe('getJenisSampahById', () => {
    it('should return null for non-existent ID', async () => {
      const result = await getJenisSampahById(999);
      expect(result).toBeNull();
    });

    it('should return jenis sampah with correct data and numeric conversions', async () => {
      const created = await createJenisSampah(testJenisSampahInput);
      const result = await getJenisSampahById(created.id);

      expect(result).not.toBeNull();
      expect(result!.kode).toBe('JS001');
      expect(result!.nama).toBe('Plastik Botol');
      expect(result!.harga_beli).toBe(2000);
      expect(result!.harga_jual).toBe(3000);
      expect(typeof result!.harga_beli).toBe('number');
      expect(typeof result!.harga_jual).toBe('number');
      expect(result!.id).toBe(created.id);
      expect(result!.created_at).toBeInstanceOf(Date);
      expect(result!.updated_at).toBeInstanceOf(Date);
    });
  });

  describe('createJenisSampah', () => {
    it('should create jenis sampah with valid input', async () => {
      const result = await createJenisSampah(testJenisSampahInput);

      expect(result.kode).toBe('JS001');
      expect(result.nama).toBe('Plastik Botol');
      expect(result.harga_beli).toBe(2000);
      expect(result.harga_jual).toBe(3000);
      expect(typeof result.harga_beli).toBe('number');
      expect(typeof result.harga_jual).toBe('number');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save jenis sampah to database correctly', async () => {
      const result = await createJenisSampah(testJenisSampahInput);

      const savedRecord = await db.select()
        .from(jenisSampahTable)
        .where(eq(jenisSampahTable.id, result.id))
        .execute();

      expect(savedRecord).toHaveLength(1);
      expect(savedRecord[0].kode).toBe('JS001');
      expect(savedRecord[0].nama).toBe('Plastik Botol');
      expect(parseFloat(savedRecord[0].harga_beli)).toBe(2000);
      expect(parseFloat(savedRecord[0].harga_jual)).toBe(3000);
    });

    it('should reject duplicate kode', async () => {
      await createJenisSampah(testJenisSampahInput);
      
      await expect(createJenisSampah(testJenisSampahInput))
        .rejects.toThrow();
    });

    it('should reject when harga_jual is not greater than harga_beli', async () => {
      const invalidInput: CreateJenisSampahInput = {
        kode: 'JS003',
        nama: 'Invalid Pricing',
        harga_beli: 3000,
        harga_jual: 2000 // Less than harga_beli
      };

      await expect(createJenisSampah(invalidInput))
        .rejects.toThrow(/harga jual must be greater than harga beli/i);
    });

    it('should reject when harga_jual equals harga_beli', async () => {
      const invalidInput: CreateJenisSampahInput = {
        kode: 'JS004',
        nama: 'Equal Pricing',
        harga_beli: 2500,
        harga_jual: 2500 // Equal to harga_beli
      };

      await expect(createJenisSampah(invalidInput))
        .rejects.toThrow(/harga jual must be greater than harga beli/i);
    });
  });

  describe('updateJenisSampah', () => {
    it('should update jenis sampah with partial data', async () => {
      const created = await createJenisSampah(testJenisSampahInput);
      
      const updateInput: UpdateJenisSampahInput = {
        id: created.id,
        nama: 'Updated Plastik Botol',
        harga_jual: 3500
      };

      const result = await updateJenisSampah(updateInput);

      expect(result.id).toBe(created.id);
      expect(result.nama).toBe('Updated Plastik Botol');
      expect(result.harga_jual).toBe(3500);
      expect(result.harga_beli).toBe(2000); // Should remain unchanged
      expect(result.kode).toBe('JS001'); // Should remain unchanged
      expect(result.updated_at).toBeInstanceOf(Date);
      expect(result.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());
    });

    it('should update all fields when provided', async () => {
      const created = await createJenisSampah(testJenisSampahInput);
      
      const updateInput: UpdateJenisSampahInput = {
        id: created.id,
        kode: 'JS001-UPDATED',
        nama: 'Completely Updated',
        harga_beli: 2500,
        harga_jual: 4000
      };

      const result = await updateJenisSampah(updateInput);

      expect(result.id).toBe(created.id);
      expect(result.kode).toBe('JS001-UPDATED');
      expect(result.nama).toBe('Completely Updated');
      expect(result.harga_beli).toBe(2500);
      expect(result.harga_jual).toBe(4000);
      expect(typeof result.harga_beli).toBe('number');
      expect(typeof result.harga_jual).toBe('number');
    });

    it('should save updated data to database', async () => {
      const created = await createJenisSampah(testJenisSampahInput);
      
      const updateInput: UpdateJenisSampahInput = {
        id: created.id,
        nama: 'Database Updated'
      };

      await updateJenisSampah(updateInput);

      const savedRecord = await db.select()
        .from(jenisSampahTable)
        .where(eq(jenisSampahTable.id, created.id))
        .execute();

      expect(savedRecord).toHaveLength(1);
      expect(savedRecord[0].nama).toBe('Database Updated');
    });

    it('should reject update for non-existent record', async () => {
      const updateInput: UpdateJenisSampahInput = {
        id: 999,
        nama: 'Non-existent'
      };

      await expect(updateJenisSampah(updateInput))
        .rejects.toThrow(/jenis sampah not found/i);
    });

    it('should reject update when harga_jual becomes less than or equal to harga_beli', async () => {
      const created = await createJenisSampah(testJenisSampahInput);
      
      const invalidUpdate: UpdateJenisSampahInput = {
        id: created.id,
        harga_jual: 1500 // Less than existing harga_beli (2000)
      };

      await expect(updateJenisSampah(invalidUpdate))
        .rejects.toThrow(/harga jual must be greater than harga beli/i);
    });

    it('should validate profitability when updating harga_beli', async () => {
      const created = await createJenisSampah(testJenisSampahInput);
      
      const invalidUpdate: UpdateJenisSampahInput = {
        id: created.id,
        harga_beli: 3500 // Greater than existing harga_jual (3000)
      };

      await expect(updateJenisSampah(invalidUpdate))
        .rejects.toThrow(/harga jual must be greater than harga beli/i);
    });

    it('should handle duplicate kode during update', async () => {
      const created1 = await createJenisSampah(testJenisSampahInput);
      const created2 = await createJenisSampah(testJenisSampahInput2);
      
      const duplicateUpdate: UpdateJenisSampahInput = {
        id: created2.id,
        kode: 'JS001' // Already used by created1
      };

      await expect(updateJenisSampah(duplicateUpdate))
        .rejects.toThrow();
    });
  });

  describe('deleteJenisSampah', () => {
    it('should return false for non-existent record', async () => {
      const result = await deleteJenisSampah(999);
      
      expect(result.success).toBe(false);
      expect(result.message).toBe('Jenis sampah not found');
    });

    it('should successfully delete jenis sampah when no foreign key constraints', async () => {
      const created = await createJenisSampah(testJenisSampahInput);
      
      const result = await deleteJenisSampah(created.id);
      
      expect(result.success).toBe(true);
      expect(result.message).toBe('Jenis sampah deleted successfully');

      // Verify record is deleted
      const deletedRecord = await getJenisSampahById(created.id);
      expect(deletedRecord).toBeNull();
    });

    it('should prevent deletion when referenced in transaksi setoran', async () => {
      // Create prerequisite data
      const jenisSampah = await createJenisSampah(testJenisSampahInput);
      
      const nasabahData = await db.insert(nasabahTable)
        .values({
          kode: 'NS001',
          nama: 'Test Nasabah',
          nik: '1234567890',
          alamat: 'Test Address',
          instansi: 'Test Institution',
          saldo: '0'
        })
        .returning()
        .execute();

      const petugasData = await db.insert(petugasTable)
        .values({
          kode: 'PT001',
          nama: 'Test Petugas',
          nik: '0987654321',
          alamat: 'Petugas Address',
          instansi: 'Petugas Institution'
        })
        .returning()
        .execute();

      // Create transaksi setoran that references this jenis sampah
      await db.insert(transaksiSetoranTable)
        .values({
          nasabah_id: nasabahData[0].id,
          petugas_id: petugasData[0].id,
          jenis_sampah_id: jenisSampah.id,
          berat: '5.5',
          nilai: '11000',
          tanggal: new Date()
        })
        .execute();

      const result = await deleteJenisSampah(jenisSampah.id);
      
      expect(result.success).toBe(false);
      expect(result.message).toBe('Cannot delete jenis sampah: it is referenced in transaction setoran records');
    });

    it('should prevent deletion when referenced in transaksi pengepul', async () => {
      // Create prerequisite data
      const jenisSampah = await createJenisSampah(testJenisSampahInput);
      
      const pengepulData = await db.insert(pengepulTable)
        .values({
          kode: 'PG001',
          nama: 'Test Pengepul',
          alamat: 'Pengepul Address'
        })
        .returning()
        .execute();

      // Create transaksi pengepul that references this jenis sampah
      await db.insert(transaksiPengepulTable)
        .values({
          pengepul_id: pengepulData[0].id,
          jenis_sampah_id: jenisSampah.id,
          berat: '10.0',
          harga_jual: '3000',
          total: '30000',
          tanggal: new Date()
        })
        .execute();

      const result = await deleteJenisSampah(jenisSampah.id);
      
      expect(result.success).toBe(false);
      expect(result.message).toBe('Cannot delete jenis sampah: it is referenced in transaction pengepul records');
    });
  });
});