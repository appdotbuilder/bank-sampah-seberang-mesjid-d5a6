import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  transaksiPengepulTable, 
  pengepulTable, 
  jenisSampahTable 
} from '../db/schema';
import { type CreateTransaksiPengepulInput } from '../schema';
import { 
  createTransaksiPengepul,
  getTransaksiPengepul,
  getTransaksiPengepulById,
  getTransaksiPengepulByDateRange,
  getTotalSampahTerkirim
} from '../handlers/transaksi_pengepul';
import { eq } from 'drizzle-orm';

describe('transaksi_pengepul handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testPengepulId: number;
  let testJenisSampahId: number;

  beforeEach(async () => {
    // Create test pengepul
    const pengepulResult = await db.insert(pengepulTable)
      .values({
        kode: 'P001',
        nama: 'Pengepul Test',
        alamat: 'Jl. Test No. 1'
      })
      .returning()
      .execute();
    testPengepulId = pengepulResult[0].id;

    // Create test jenis sampah
    const jenisSampahResult = await db.insert(jenisSampahTable)
      .values({
        kode: 'JS001',
        nama: 'Plastik',
        harga_beli: '2000.00',
        harga_jual: '2500.00'
      })
      .returning()
      .execute();
    testJenisSampahId = jenisSampahResult[0].id;
  });

  describe('createTransaksiPengepul', () => {
    const testInput: CreateTransaksiPengepulInput = {
      pengepul_id: 0, // Will be set in test
      jenis_sampah_id: 0, // Will be set in test
      berat: 10.5,
      harga_jual: 2500,
      tanggal: new Date('2024-01-15')
    };

    it('should create a transaksi pengepul', async () => {
      const input = {
        ...testInput,
        pengepul_id: testPengepulId,
        jenis_sampah_id: testJenisSampahId
      };

      const result = await createTransaksiPengepul(input);

      expect(result.pengepul_id).toEqual(testPengepulId);
      expect(result.jenis_sampah_id).toEqual(testJenisSampahId);
      expect(result.berat).toEqual(10.5);
      expect(typeof result.berat).toEqual('number');
      expect(result.harga_jual).toEqual(2500);
      expect(typeof result.harga_jual).toEqual('number');
      expect(result.total).toEqual(26250); // 10.5 * 2500
      expect(typeof result.total).toEqual('number');
      expect(result.tanggal).toEqual(new Date('2024-01-15'));
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
    });

    it('should use current date when tanggal not provided', async () => {
      const input = {
        pengepul_id: testPengepulId,
        jenis_sampah_id: testJenisSampahId,
        berat: 5.0,
        harga_jual: 3000
      };

      const before = new Date();
      const result = await createTransaksiPengepul(input);
      const after = new Date();

      expect(result.tanggal >= before).toBe(true);
      expect(result.tanggal <= after).toBe(true);
      expect(result.total).toEqual(15000); // 5.0 * 3000
    });

    it('should save transaksi pengepul to database', async () => {
      const input = {
        ...testInput,
        pengepul_id: testPengepulId,
        jenis_sampah_id: testJenisSampahId
      };

      const result = await createTransaksiPengepul(input);

      const transactions = await db.select()
        .from(transaksiPengepulTable)
        .where(eq(transaksiPengepulTable.id, result.id))
        .execute();

      expect(transactions).toHaveLength(1);
      expect(transactions[0].pengepul_id).toEqual(testPengepulId);
      expect(transactions[0].jenis_sampah_id).toEqual(testJenisSampahId);
      expect(parseFloat(transactions[0].berat)).toEqual(10.5);
      expect(parseFloat(transactions[0].harga_jual)).toEqual(2500);
      expect(parseFloat(transactions[0].total)).toEqual(26250);
    });

    it('should throw error when pengepul not found', async () => {
      const input = {
        ...testInput,
        pengepul_id: 99999, // Non-existent ID
        jenis_sampah_id: testJenisSampahId
      };

      expect(createTransaksiPengepul(input)).rejects.toThrow(/pengepul.*not found/i);
    });

    it('should throw error when jenis sampah not found', async () => {
      const input = {
        ...testInput,
        pengepul_id: testPengepulId,
        jenis_sampah_id: 99999 // Non-existent ID
      };

      expect(createTransaksiPengepul(input)).rejects.toThrow(/jenis sampah.*not found/i);
    });
  });

  describe('getTransaksiPengepul', () => {
    beforeEach(async () => {
      // Create test transactions
      await db.insert(transaksiPengepulTable)
        .values([
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '15.0',
            harga_jual: '2000.00',
            total: '30000.00',
            tanggal: new Date('2024-01-10')
          },
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '20.5',
            harga_jual: '2500.00',
            total: '51250.00',
            tanggal: new Date('2024-01-15')
          }
        ])
        .execute();
    });

    it('should fetch all transaksi pengepul', async () => {
      const results = await getTransaksiPengepul();

      expect(results).toHaveLength(2);
      
      const transaction1 = results.find(t => t.berat === 15.0);
      const transaction2 = results.find(t => t.berat === 20.5);

      expect(transaction1).toBeDefined();
      expect(transaction1!.pengepul_id).toEqual(testPengepulId);
      expect(transaction1!.jenis_sampah_id).toEqual(testJenisSampahId);
      expect(typeof transaction1!.berat).toEqual('number');
      expect(transaction1!.harga_jual).toEqual(2000);
      expect(transaction1!.total).toEqual(30000);

      expect(transaction2).toBeDefined();
      expect(transaction2!.berat).toEqual(20.5);
      expect(transaction2!.harga_jual).toEqual(2500);
      expect(transaction2!.total).toEqual(51250);
    });

    it('should return empty array when no transactions exist', async () => {
      await db.delete(transaksiPengepulTable).execute();
      
      const results = await getTransaksiPengepul();
      
      expect(results).toHaveLength(0);
    });
  });

  describe('getTransaksiPengepulById', () => {
    let testTransactionId: number;

    beforeEach(async () => {
      const result = await db.insert(transaksiPengepulTable)
        .values({
          pengepul_id: testPengepulId,
          jenis_sampah_id: testJenisSampahId,
          berat: '12.0',
          harga_jual: '3000.00',
          total: '36000.00',
          tanggal: new Date('2024-01-20')
        })
        .returning()
        .execute();
      testTransactionId = result[0].id;
    });

    it('should fetch transaksi pengepul by ID', async () => {
      const result = await getTransaksiPengepulById(testTransactionId);

      expect(result).toBeDefined();
      expect(result!.id).toEqual(testTransactionId);
      expect(result!.pengepul_id).toEqual(testPengepulId);
      expect(result!.jenis_sampah_id).toEqual(testJenisSampahId);
      expect(result!.berat).toEqual(12.0);
      expect(typeof result!.berat).toEqual('number');
      expect(result!.harga_jual).toEqual(3000);
      expect(result!.total).toEqual(36000);
      expect(result!.tanggal).toEqual(new Date('2024-01-20'));
    });

    it('should return null when transaction not found', async () => {
      const result = await getTransaksiPengepulById(99999);
      
      expect(result).toBeNull();
    });
  });

  describe('getTransaksiPengepulByDateRange', () => {
    beforeEach(async () => {
      // Create transactions with different dates
      await db.insert(transaksiPengepulTable)
        .values([
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '10.0',
            harga_jual: '2000.00',
            total: '20000.00',
            tanggal: new Date('2024-01-05') // Before range
          },
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '15.0',
            harga_jual: '2500.00',
            total: '37500.00',
            tanggal: new Date('2024-01-10') // In range
          },
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '20.0',
            harga_jual: '3000.00',
            total: '60000.00',
            tanggal: new Date('2024-01-15') // In range
          },
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '25.0',
            harga_jual: '2800.00',
            total: '70000.00',
            tanggal: new Date('2024-01-25') // After range
          }
        ])
        .execute();
    });

    it('should fetch transactions within date range', async () => {
      const startDate = new Date('2024-01-08');
      const endDate = new Date('2024-01-20');

      const results = await getTransaksiPengepulByDateRange(startDate, endDate);

      expect(results).toHaveLength(2);
      
      const weights = results.map(r => r.berat).sort();
      expect(weights).toEqual([15.0, 20.0]);

      // Verify all transactions are within date range
      results.forEach(result => {
        expect(result.tanggal >= startDate).toBe(true);
        expect(result.tanggal <= endDate).toBe(true);
        expect(typeof result.berat).toEqual('number');
        expect(typeof result.total).toEqual('number');
      });
    });

    it('should return empty array when no transactions in range', async () => {
      const startDate = new Date('2024-02-01');
      const endDate = new Date('2024-02-28');

      const results = await getTransaksiPengepulByDateRange(startDate, endDate);

      expect(results).toHaveLength(0);
    });
  });

  describe('getTotalSampahTerkirim', () => {
    it('should return 0 when no transactions exist', async () => {
      const total = await getTotalSampahTerkirim();
      
      expect(total).toEqual(0);
    });

    it('should calculate total weight of all transactions', async () => {
      await db.insert(transaksiPengepulTable)
        .values([
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '15.5',
            harga_jual: '2000.00',
            total: '31000.00',
            tanggal: new Date('2024-01-10')
          },
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '24.5',
            harga_jual: '2500.00',
            total: '61250.00',
            tanggal: new Date('2024-01-15')
          },
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '10.0',
            harga_jual: '3000.00',
            total: '30000.00',
            tanggal: new Date('2024-01-20')
          }
        ])
        .execute();

      const total = await getTotalSampahTerkirim();

      expect(total).toEqual(50.0); // 15.5 + 24.5 + 10.0
      expect(typeof total).toEqual('number');
    });

    it('should handle decimal weights correctly', async () => {
      await db.insert(transaksiPengepulTable)
        .values([
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '12.75',
            harga_jual: '2000.00',
            total: '25500.00',
            tanggal: new Date('2024-01-10')
          },
          {
            pengepul_id: testPengepulId,
            jenis_sampah_id: testJenisSampahId,
            berat: '8.25',
            harga_jual: '2500.00',
            total: '20625.00',
            tanggal: new Date('2024-01-15')
          }
        ])
        .execute();

      const total = await getTotalSampahTerkirim();

      expect(total).toEqual(21.0); // 12.75 + 8.25
    });
  });
});