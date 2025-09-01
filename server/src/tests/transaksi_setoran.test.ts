import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  transaksiSetoranTable, 
  nasabahTable, 
  petugasTable, 
  jenisSampahTable 
} from '../db/schema';
import { type CreateTransaksiSetoranInput } from '../schema';
import { 
  getTransaksiSetoran,
  getTransaksiSetoranById,
  createTransaksiSetoran,
  getTransaksiSetoranByNasabah,
  getTransaksiSetoranByDateRange
} from '../handlers/transaksi_setoran';
import { eq } from 'drizzle-orm';

describe('transaksi setoran handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create prerequisite data
  const createPrerequisites = async () => {
    // Create nasabah
    const [nasabah] = await db.insert(nasabahTable)
      .values({
        kode: 'NAS001',
        nama: 'John Doe',
        nik: '1234567890',
        alamat: 'Jl. Test 123',
        instansi: 'Test Company',
        saldo: '50000'
      })
      .returning()
      .execute();

    // Create petugas
    const [petugas] = await db.insert(petugasTable)
      .values({
        kode: 'PET001',
        nama: 'Jane Smith',
        nik: '0987654321',
        alamat: 'Jl. Petugas 456',
        instansi: 'Waste Management'
      })
      .returning()
      .execute();

    // Create jenis sampah
    const [jenisSampah] = await db.insert(jenisSampahTable)
      .values({
        kode: 'JS001',
        nama: 'Plastik',
        harga_beli: '2000',
        harga_jual: '2500'
      })
      .returning()
      .execute();

    return { nasabah, petugas, jenisSampah };
  };

  describe('createTransaksiSetoran', () => {
    it('should create a transaksi setoran with correct nilai calculation', async () => {
      const { nasabah, petugas, jenisSampah } = await createPrerequisites();
      
      const testInput: CreateTransaksiSetoranInput = {
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 5.5,
        tanggal: new Date('2024-01-15')
      };

      const result = await createTransaksiSetoran(testInput);

      // Verify basic fields
      expect(result.nasabah_id).toEqual(nasabah.id);
      expect(result.petugas_id).toEqual(petugas.id);
      expect(result.jenis_sampah_id).toEqual(jenisSampah.id);
      expect(result.berat).toEqual(5.5);
      expect(result.tanggal).toEqual(testInput.tanggal!);
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);

      // Verify nilai calculation (berat × harga_beli = 5.5 × 2000 = 11000)
      expect(result.nilai).toEqual(11000);
      expect(typeof result.nilai).toBe('number');
    });

    it('should update nasabah saldo correctly', async () => {
      const { nasabah, petugas, jenisSampah } = await createPrerequisites();
      
      const initialSaldo = parseFloat(nasabah.saldo);
      const berat = 3.0;
      const expectedNilai = berat * parseFloat(jenisSampah.harga_beli); // 3.0 × 2000 = 6000
      
      const testInput: CreateTransaksiSetoranInput = {
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: berat
      };

      await createTransaksiSetoran(testInput);

      // Check updated nasabah saldo
      const [updatedNasabah] = await db.select()
        .from(nasabahTable)
        .where(eq(nasabahTable.id, nasabah.id))
        .execute();

      const newSaldo = parseFloat(updatedNasabah.saldo);
      expect(newSaldo).toEqual(initialSaldo + expectedNilai);
    });

    it('should use current date when tanggal not provided', async () => {
      const { nasabah, petugas, jenisSampah } = await createPrerequisites();
      
      const testInput: CreateTransaksiSetoranInput = {
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 2.5
      };

      const beforeTime = new Date();
      const result = await createTransaksiSetoran(testInput);
      const afterTime = new Date();

      expect(result.tanggal).toBeInstanceOf(Date);
      expect(result.tanggal >= beforeTime).toBe(true);
      expect(result.tanggal <= afterTime).toBe(true);
    });

    it('should save transaction to database', async () => {
      const { nasabah, petugas, jenisSampah } = await createPrerequisites();
      
      const testInput: CreateTransaksiSetoranInput = {
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 4.0,
        tanggal: new Date('2024-01-20')
      };

      const result = await createTransaksiSetoran(testInput);

      // Verify in database
      const [saved] = await db.select()
        .from(transaksiSetoranTable)
        .where(eq(transaksiSetoranTable.id, result.id))
        .execute();

      expect(saved).toBeDefined();
      expect(saved.nasabah_id).toEqual(nasabah.id);
      expect(parseFloat(saved.berat)).toEqual(4.0);
      expect(parseFloat(saved.nilai)).toEqual(8000); // 4.0 × 2000
    });

    it('should throw error for non-existent nasabah', async () => {
      const { petugas, jenisSampah } = await createPrerequisites();
      
      const testInput: CreateTransaksiSetoranInput = {
        nasabah_id: 99999,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 1.0
      };

      expect(createTransaksiSetoran(testInput)).rejects.toThrow(/nasabah.*not found/i);
    });

    it('should throw error for non-existent petugas', async () => {
      const { nasabah, jenisSampah } = await createPrerequisites();
      
      const testInput: CreateTransaksiSetoranInput = {
        nasabah_id: nasabah.id,
        petugas_id: 99999,
        jenis_sampah_id: jenisSampah.id,
        berat: 1.0
      };

      expect(createTransaksiSetoran(testInput)).rejects.toThrow(/petugas.*not found/i);
    });

    it('should throw error for non-existent jenis sampah', async () => {
      const { nasabah, petugas } = await createPrerequisites();
      
      const testInput: CreateTransaksiSetoranInput = {
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: 99999,
        berat: 1.0
      };

      expect(createTransaksiSetoran(testInput)).rejects.toThrow(/jenis sampah.*not found/i);
    });
  });

  describe('getTransaksiSetoran', () => {
    it('should return empty array when no transactions exist', async () => {
      const result = await getTransaksiSetoran();
      expect(result).toEqual([]);
    });

    it('should fetch all transaksi setoran with related data', async () => {
      const { nasabah, petugas, jenisSampah } = await createPrerequisites();
      
      // Create multiple transactions
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 2.0,
        tanggal: new Date('2024-01-10')
      });
      
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 3.5,
        tanggal: new Date('2024-01-15')
      });

      const result = await getTransaksiSetoran();
      
      expect(result).toHaveLength(2);
      
      // Verify first transaction
      expect(result[0].berat).toEqual(2.0);
      expect(result[0].nilai).toEqual(4000); // 2.0 × 2000
      expect(typeof result[0].berat).toBe('number');
      expect(typeof result[0].nilai).toBe('number');
      
      // Verify second transaction
      expect(result[1].berat).toEqual(3.5);
      expect(result[1].nilai).toEqual(7000); // 3.5 × 2000
    });
  });

  describe('getTransaksiSetoranById', () => {
    it('should return null for non-existent transaction', async () => {
      const result = await getTransaksiSetoranById(99999);
      expect(result).toBeNull();
    });

    it('should fetch specific transaksi setoran by id', async () => {
      const { nasabah, petugas, jenisSampah } = await createPrerequisites();
      
      const created = await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 1.5,
        tanggal: new Date('2024-01-12')
      });

      const result = await getTransaksiSetoranById(created.id);
      
      expect(result).not.toBeNull();
      expect(result!.id).toEqual(created.id);
      expect(result!.berat).toEqual(1.5);
      expect(result!.nilai).toEqual(3000); // 1.5 × 2000
      expect(result!.nasabah_id).toEqual(nasabah.id);
      expect(result!.petugas_id).toEqual(petugas.id);
      expect(result!.jenis_sampah_id).toEqual(jenisSampah.id);
    });
  });

  describe('getTransaksiSetoranByNasabah', () => {
    it('should return empty array for nasabah with no transactions', async () => {
      const result = await getTransaksiSetoranByNasabah(99999);
      expect(result).toEqual([]);
    });

    it('should fetch transactions for specific nasabah', async () => {
      const { nasabah, petugas, jenisSampah } = await createPrerequisites();
      
      // Create another nasabah
      const [nasabah2] = await db.insert(nasabahTable)
        .values({
          kode: 'NAS002',
          nama: 'Second User',
          nik: '1111111111',
          alamat: 'Jl. Second 789',
          instansi: 'Second Company',
          saldo: '25000'
        })
        .returning()
        .execute();

      // Create transactions for both nasabah
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 2.0
      });
      
      await createTransaksiSetoran({
        nasabah_id: nasabah2.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 3.0
      });
      
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 1.5
      });

      const result = await getTransaksiSetoranByNasabah(nasabah.id);
      
      expect(result).toHaveLength(2);
      result.forEach(transaction => {
        expect(transaction.nasabah_id).toEqual(nasabah.id);
      });
      
      // Verify specific transactions
      const berats = result.map(t => t.berat).sort();
      expect(berats).toEqual([1.5, 2.0]);
    });
  });

  describe('getTransaksiSetoranByDateRange', () => {
    it('should return empty array when no transactions in range', async () => {
      const startDate = new Date('2024-06-01');
      const endDate = new Date('2024-06-30');
      
      const result = await getTransaksiSetoranByDateRange(startDate, endDate);
      expect(result).toEqual([]);
    });

    it('should fetch transactions within date range', async () => {
      const { nasabah, petugas, jenisSampah } = await createPrerequisites();
      
      // Create transactions on different dates
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 1.0,
        tanggal: new Date('2024-01-05') // Before range
      });
      
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 2.0,
        tanggal: new Date('2024-01-15') // In range
      });
      
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 3.0,
        tanggal: new Date('2024-01-25') // In range
      });
      
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 4.0,
        tanggal: new Date('2024-02-05') // After range
      });

      const startDate = new Date('2024-01-10');
      const endDate = new Date('2024-01-31');
      
      const result = await getTransaksiSetoranByDateRange(startDate, endDate);
      
      expect(result).toHaveLength(2);
      
      // Verify transactions are within date range
      result.forEach(transaction => {
        expect(transaction.tanggal.getTime() >= startDate.getTime()).toBe(true);
        expect(transaction.tanggal.getTime() <= endDate.getTime()).toBe(true);
      });
      
      // Verify specific transactions (sorted by berat for consistency)
      const berats = result.map(t => t.berat).sort();
      expect(berats).toEqual([2.0, 3.0]);
    });

    it('should include transactions on boundary dates', async () => {
      const { nasabah, petugas, jenisSampah } = await createPrerequisites();
      
      const startDate = new Date('2024-01-10');
      const endDate = new Date('2024-01-20');
      
      // Create transactions on boundary dates
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 1.0,
        tanggal: startDate
      });
      
      await createTransaksiSetoran({
        nasabah_id: nasabah.id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah.id,
        berat: 2.0,
        tanggal: endDate
      });

      const result = await getTransaksiSetoranByDateRange(startDate, endDate);
      
      expect(result).toHaveLength(2);
      const berats = result.map(t => t.berat).sort();
      expect(berats).toEqual([1.0, 2.0]);
    });
  });
});