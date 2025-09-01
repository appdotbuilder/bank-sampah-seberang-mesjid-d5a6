import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { pengepulTable, transaksiPengepulTable, jenisSampahTable } from '../db/schema';
import { type CreatePengepulInput } from '../schema';
import { 
  getPengepul, 
  getPengepulById, 
  createPengepul, 
  updatePengepul, 
  deletePengepul 
} from '../handlers/pengepul';
import { eq } from 'drizzle-orm';

const testInput: CreatePengepulInput = {
  kode: 'PG001',
  nama: 'CV Pengepul Sejahtera',
  alamat: 'Jl. Industri No. 123, Jakarta'
};

describe('Pengepul Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createPengepul', () => {
    it('should create a pengepul', async () => {
      const result = await createPengepul(testInput);

      expect(result.kode).toEqual('PG001');
      expect(result.nama).toEqual('CV Pengepul Sejahtera');
      expect(result.alamat).toEqual('Jl. Industri No. 123, Jakarta');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save pengepul to database', async () => {
      const result = await createPengepul(testInput);

      const pengepulFromDb = await db.select()
        .from(pengepulTable)
        .where(eq(pengepulTable.id, result.id))
        .execute();

      expect(pengepulFromDb).toHaveLength(1);
      expect(pengepulFromDb[0].kode).toEqual('PG001');
      expect(pengepulFromDb[0].nama).toEqual('CV Pengepul Sejahtera');
      expect(pengepulFromDb[0].alamat).toEqual('Jl. Industri No. 123, Jakarta');
    });

    it('should reject duplicate kode', async () => {
      await createPengepul(testInput);
      
      expect(createPengepul(testInput)).rejects.toThrow();
    });
  });

  describe('getPengepul', () => {
    it('should return empty array when no pengepul exist', async () => {
      const results = await getPengepul();
      expect(results).toHaveLength(0);
    });

    it('should return all pengepul', async () => {
      const pengepul1 = await createPengepul(testInput);
      const pengepul2 = await createPengepul({
        kode: 'PG002',
        nama: 'UD Barokah Jaya',
        alamat: 'Jl. Raya No. 456, Bandung'
      });

      const results = await getPengepul();
      
      expect(results).toHaveLength(2);
      expect(results.map(p => p.id)).toContain(pengepul1.id);
      expect(results.map(p => p.id)).toContain(pengepul2.id);
    });
  });

  describe('getPengepulById', () => {
    it('should return null for non-existent id', async () => {
      const result = await getPengepulById(999);
      expect(result).toBeNull();
    });

    it('should return pengepul by id', async () => {
      const created = await createPengepul(testInput);
      const result = await getPengepulById(created.id);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(created.id);
      expect(result!.kode).toEqual('PG001');
      expect(result!.nama).toEqual('CV Pengepul Sejahtera');
      expect(result!.alamat).toEqual('Jl. Industri No. 123, Jakarta');
    });
  });

  describe('updatePengepul', () => {
    it('should throw error for non-existent pengepul', async () => {
      expect(updatePengepul({ 
        id: 999, 
        nama: 'Updated Name' 
      })).rejects.toThrow(/not found/i);
    });

    it('should update pengepul fields', async () => {
      const created = await createPengepul(testInput);
      
      const updateData = {
        id: created.id,
        nama: 'CV Pengepul Makmur Updated',
        alamat: 'Jl. Baru No. 789, Surabaya'
      };

      const result = await updatePengepul(updateData);

      expect(result.id).toEqual(created.id);
      expect(result.kode).toEqual(created.kode); // Should remain unchanged
      expect(result.nama).toEqual('CV Pengepul Makmur Updated');
      expect(result.alamat).toEqual('Jl. Baru No. 789, Surabaya');
      expect(result.updated_at).not.toEqual(created.updated_at);
    });

    it('should update only provided fields', async () => {
      const created = await createPengepul(testInput);
      
      const result = await updatePengepul({
        id: created.id,
        nama: 'Only Name Updated'
      });

      expect(result.nama).toEqual('Only Name Updated');
      expect(result.kode).toEqual(created.kode);
      expect(result.alamat).toEqual(created.alamat);
    });

    it('should update pengepul in database', async () => {
      const created = await createPengepul(testInput);
      
      await updatePengepul({
        id: created.id,
        nama: 'Database Updated Name',
        alamat: 'Database Updated Address'
      });

      const pengepulFromDb = await db.select()
        .from(pengepulTable)
        .where(eq(pengepulTable.id, created.id))
        .execute();

      expect(pengepulFromDb[0].nama).toEqual('Database Updated Name');
      expect(pengepulFromDb[0].alamat).toEqual('Database Updated Address');
    });

    it('should reject duplicate kode when updating', async () => {
      const pengepul1 = await createPengepul(testInput);
      const pengepul2 = await createPengepul({
        kode: 'PG002',
        nama: 'Different Pengepul',
        alamat: 'Different Address'
      });

      expect(updatePengepul({
        id: pengepul2.id,
        kode: pengepul1.kode // Try to use existing kode
      })).rejects.toThrow();
    });
  });

  describe('deletePengepul', () => {
    it('should throw error for non-existent pengepul', async () => {
      expect(deletePengepul(999)).rejects.toThrow(/not found/i);
    });

    it('should delete pengepul successfully', async () => {
      const created = await createPengepul(testInput);
      
      const result = await deletePengepul(created.id);

      expect(result.success).toBe(true);
      expect(result.message).toEqual('Pengepul deleted successfully');

      // Verify deletion
      const pengepulFromDb = await db.select()
        .from(pengepulTable)
        .where(eq(pengepulTable.id, created.id))
        .execute();

      expect(pengepulFromDb).toHaveLength(0);
    });

    it('should prevent deletion when pengepul has transactions', async () => {
      // Create required entities first
      const pengepul = await createPengepul(testInput);
      
      // Create jenis sampah for the transaction
      const jenisSampah = await db.insert(jenisSampahTable)
        .values({
          kode: 'JS001',
          nama: 'Plastik Botol',
          harga_beli: '5000',
          harga_jual: '6000'
        })
        .returning()
        .execute();

      // Create transaction that references the pengepul
      await db.insert(transaksiPengepulTable)
        .values({
          pengepul_id: pengepul.id,
          jenis_sampah_id: jenisSampah[0].id,
          berat: '10.5',
          harga_jual: '6000',
          total: '63000',
          tanggal: new Date()
        })
        .execute();

      const result = await deletePengepul(pengepul.id);

      expect(result.success).toBe(false);
      expect(result.message).toEqual('Cannot delete pengepul with existing transactions');

      // Verify pengepul still exists
      const pengepulFromDb = await db.select()
        .from(pengepulTable)
        .where(eq(pengepulTable.id, pengepul.id))
        .execute();

      expect(pengepulFromDb).toHaveLength(1);
    });
  });
});