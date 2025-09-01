import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  transaksiTarikTable, 
  nasabahTable, 
  petugasTable 
} from '../db/schema';
import { type CreateTransaksiTarikInput } from '../schema';
import {
  createTransaksiTarik,
  getTransaksiTarik,
  getTransaksiTarikById,
  getTransaksiTarikByNasabah,
  getTransaksiTarikByDateRange,
  getRecentTransaksiTarik
} from '../handlers/transaksi_tarik';
import { eq } from 'drizzle-orm';

describe('transaksi_tarik handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Create test data
  const createTestData = async () => {
    // Create nasabah with initial saldo
    const nasabahResult = await db.insert(nasabahTable)
      .values({
        kode: 'N001',
        nama: 'Test Nasabah',
        nik: '1234567890123456',
        alamat: 'Test Address',
        instansi: 'Test Institution',
        saldo: '150000' // Sufficient balance
      })
      .returning()
      .execute();

    // Create another nasabah with low saldo
    const poorNasabahResult = await db.insert(nasabahTable)
      .values({
        kode: 'N002',
        nama: 'Poor Nasabah',
        nik: '1234567890123457',
        alamat: 'Test Address 2',
        instansi: 'Test Institution 2',
        saldo: '5000' // Insufficient balance for large withdrawals
      })
      .returning()
      .execute();

    // Create petugas
    const petugasResult = await db.insert(petugasTable)
      .values({
        kode: 'P001',
        nama: 'Test Petugas',
        nik: '9876543210123456',
        alamat: 'Petugas Address',
        instansi: 'Bank Sampah'
      })
      .returning()
      .execute();

    return {
      nasabah: nasabahResult[0],
      poorNasabah: poorNasabahResult[0],
      petugas: petugasResult[0]
    };
  };

  const testInput: CreateTransaksiTarikInput = {
    nasabah_id: 1,
    petugas_id: 1,
    jumlah: 50000,
    tanggal: new Date('2024-01-15')
  };

  describe('createTransaksiTarik', () => {
    it('should create transaksi tarik successfully', async () => {
      const testData = await createTestData();
      
      const input: CreateTransaksiTarikInput = {
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 50000,
        tanggal: new Date('2024-01-15')
      };

      const result = await createTransaksiTarik(input);

      // Verify transaksi tarik creation
      expect(result.nasabah_id).toEqual(testData.nasabah.id);
      expect(result.petugas_id).toEqual(testData.petugas.id);
      expect(result.jumlah).toEqual(50000);
      expect(typeof result.jumlah).toBe('number');
      expect(result.tanggal).toEqual(new Date('2024-01-15'));
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
    });

    it('should update nasabah saldo after withdrawal', async () => {
      const testData = await createTestData();
      
      const input: CreateTransaksiTarikInput = {
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 50000
      };

      await createTransaksiTarik(input);

      // Check updated saldo
      const updatedNasabah = await db.select()
        .from(nasabahTable)
        .where(eq(nasabahTable.id, testData.nasabah.id))
        .execute();

      expect(parseFloat(updatedNasabah[0].saldo)).toEqual(100000); // 150000 - 50000
    });

    it('should use current date when tanggal not provided', async () => {
      const testData = await createTestData();
      
      const input: CreateTransaksiTarikInput = {
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 30000
      };

      const before = new Date();
      const result = await createTransaksiTarik(input);
      const after = new Date();

      expect(result.tanggal.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(result.tanggal.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('should throw error when nasabah not found', async () => {
      const testData = await createTestData();
      
      const input: CreateTransaksiTarikInput = {
        nasabah_id: 999, // Non-existent ID
        petugas_id: testData.petugas.id,
        jumlah: 50000
      };

      await expect(createTransaksiTarik(input)).rejects.toThrow(/nasabah not found/i);
    });

    it('should throw error when petugas not found', async () => {
      const testData = await createTestData();
      
      const input: CreateTransaksiTarikInput = {
        nasabah_id: testData.nasabah.id,
        petugas_id: 999, // Non-existent ID
        jumlah: 50000
      };

      await expect(createTransaksiTarik(input)).rejects.toThrow(/petugas not found/i);
    });

    it('should throw error when insufficient saldo', async () => {
      const testData = await createTestData();
      
      const input: CreateTransaksiTarikInput = {
        nasabah_id: testData.poorNasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 50000 // More than available saldo (5000)
      };

      await expect(createTransaksiTarik(input)).rejects.toThrow(/insufficient saldo/i);
    });
  });

  describe('getTransaksiTarik', () => {
    it('should get all transaksi tarik', async () => {
      const testData = await createTestData();

      // Create test transactions
      await createTransaksiTarik({
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 30000
      });

      await createTransaksiTarik({
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 20000
      });

      const results = await getTransaksiTarik();

      expect(results).toHaveLength(2);
      expect(results[0].nasabah_id).toEqual(testData.nasabah.id);
      expect(results[0].petugas_id).toEqual(testData.petugas.id);
      expect(typeof results[0].jumlah).toBe('number');
      expect(results[0].created_at).toBeInstanceOf(Date);
    });

    it('should return empty array when no transactions exist', async () => {
      const results = await getTransaksiTarik();
      expect(results).toHaveLength(0);
    });
  });

  describe('getTransaksiTarikById', () => {
    it('should get transaksi tarik by ID', async () => {
      const testData = await createTestData();

      const created = await createTransaksiTarik({
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 40000,
        tanggal: new Date('2024-01-10')
      });

      const result = await getTransaksiTarikById(created.id);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(created.id);
      expect(result!.nasabah_id).toEqual(testData.nasabah.id);
      expect(result!.jumlah).toEqual(40000);
      expect(typeof result!.jumlah).toBe('number');
      expect(result!.tanggal).toEqual(new Date('2024-01-10'));
    });

    it('should return null when transaksi tarik not found', async () => {
      const result = await getTransaksiTarikById(999);
      expect(result).toBeNull();
    });
  });

  describe('getTransaksiTarikByNasabah', () => {
    it('should get transaksi tarik for specific nasabah', async () => {
      const testData = await createTestData();

      // Create transactions for different nasabah
      await createTransaksiTarik({
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 30000
      });

      await createTransaksiTarik({
        nasabah_id: testData.poorNasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 3000
      });

      const results = await getTransaksiTarikByNasabah(testData.nasabah.id);

      expect(results).toHaveLength(1);
      expect(results[0].nasabah_id).toEqual(testData.nasabah.id);
      expect(results[0].jumlah).toEqual(30000);
      expect(typeof results[0].jumlah).toBe('number');
    });

    it('should return empty array when no transactions for nasabah', async () => {
      const results = await getTransaksiTarikByNasabah(999);
      expect(results).toHaveLength(0);
    });
  });

  describe('getTransaksiTarikByDateRange', () => {
    it('should get transaksi tarik within date range', async () => {
      const testData = await createTestData();

      // Create transactions with different dates
      await createTransaksiTarik({
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 25000,
        tanggal: new Date('2024-01-10')
      });

      await createTransaksiTarik({
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 30000,
        tanggal: new Date('2024-01-15')
      });

      await createTransaksiTarik({
        nasabah_id: testData.nasabah.id,
        petugas_id: testData.petugas.id,
        jumlah: 20000,
        tanggal: new Date('2024-01-25') // Outside range
      });

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-20');
      const results = await getTransaksiTarikByDateRange(startDate, endDate);

      expect(results).toHaveLength(2);
      results.forEach(transaction => {
        expect(transaction.tanggal.getTime()).toBeGreaterThanOrEqual(startDate.getTime());
        expect(transaction.tanggal.getTime()).toBeLessThanOrEqual(endDate.getTime());
        expect(typeof transaction.jumlah).toBe('number');
      });
    });

    it('should return empty array when no transactions in date range', async () => {
      const startDate = new Date('2025-01-01');
      const endDate = new Date('2025-01-31');
      const results = await getTransaksiTarikByDateRange(startDate, endDate);
      
      expect(results).toHaveLength(0);
    });
  });

  describe('getRecentTransaksiTarik', () => {
    it('should get recent transaksi tarik with default limit', async () => {
      const testData = await createTestData();

      // Create multiple transactions
      for (let i = 0; i < 15; i++) {
        await createTransaksiTarik({
          nasabah_id: testData.nasabah.id,
          petugas_id: testData.petugas.id,
          jumlah: 1000 + i
        });
      }

      const results = await getRecentTransaksiTarik();

      expect(results).toHaveLength(10); // Default limit
      results.forEach(transaction => {
        expect(typeof transaction.jumlah).toBe('number');
        expect(transaction.created_at).toBeInstanceOf(Date);
      });

      // Verify ordering - most recent first
      for (let i = 0; i < results.length - 1; i++) {
        expect(results[i].created_at.getTime()).toBeGreaterThanOrEqual(
          results[i + 1].created_at.getTime()
        );
      }
    });

    it('should get recent transaksi tarik with custom limit', async () => {
      const testData = await createTestData();

      // Create test transactions
      for (let i = 0; i < 8; i++) {
        await createTransaksiTarik({
          nasabah_id: testData.nasabah.id,
          petugas_id: testData.petugas.id,
          jumlah: 5000 + i
        });
      }

      const results = await getRecentTransaksiTarik(5);

      expect(results).toHaveLength(5); // Custom limit
      results.forEach(transaction => {
        expect(typeof transaction.jumlah).toBe('number');
      });
    });

    it('should return empty array when no transactions exist', async () => {
      const results = await getRecentTransaksiTarik();
      expect(results).toHaveLength(0);
    });
  });
});