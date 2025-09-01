import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  nasabahTable, 
  petugasTable, 
  jenisSampahTable, 
  transaksiSetoranTable, 
  transaksiTarikTable 
} from '../db/schema';
import { type LaporanQuery } from '../schema';
import { 
  getLaporanTransaksi, 
  getLaporanNasabah, 
  generateNotaPenyetoran, 
  generateBuktiPenarikan 
} from '../handlers/laporan';

describe('Laporan handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test data
  const createTestData = async () => {
    // Create nasabah
    const nasabahResult = await db.insert(nasabahTable)
      .values({
        kode: 'NAS001',
        nama: 'John Doe',
        nik: '1234567890',
        alamat: 'Jl. Test',
        instansi: 'Test Corp',
        saldo: '100000'
      })
      .returning()
      .execute();

    // Create petugas
    const petugasResult = await db.insert(petugasTable)
      .values({
        kode: 'PET001',
        nama: 'Jane Smith',
        nik: '0987654321',
        alamat: 'Jl. Petugas',
        instansi: 'Bank Sampah'
      })
      .returning()
      .execute();

    // Create jenis sampah
    const jenisSampahResult = await db.insert(jenisSampahTable)
      .values({
        kode: 'JS001',
        nama: 'Plastik Botol',
        harga_beli: '2000',
        harga_jual: '3000'
      })
      .returning()
      .execute();

    const nasabah = nasabahResult[0];
    const petugas = petugasResult[0];
    const jenisSampah = jenisSampahResult[0];

    // Create transaksi setoran with specific dates
    const today = new Date('2024-01-03T10:00:00Z');
    const yesterday = new Date('2024-01-02T10:00:00Z');
    const twoDaysAgo = new Date('2024-01-01T10:00:00Z');

    const setoranResult = await db.insert(transaksiSetoranTable)
      .values([
        {
          nasabah_id: nasabah.id,
          petugas_id: petugas.id,
          jenis_sampah_id: jenisSampah.id,
          berat: '5.5',
          nilai: '11000',
          tanggal: today
        },
        {
          nasabah_id: nasabah.id,
          petugas_id: petugas.id,
          jenis_sampah_id: jenisSampah.id,
          berat: '3.0',
          nilai: '6000',
          tanggal: yesterday
        },
        {
          nasabah_id: nasabah.id,
          petugas_id: petugas.id,
          jenis_sampah_id: jenisSampah.id,
          berat: '2.0',
          nilai: '4000',
          tanggal: twoDaysAgo
        }
      ])
      .returning()
      .execute();

    // Create transaksi tarik
    const tarikResult = await db.insert(transaksiTarikTable)
      .values([
        {
          nasabah_id: nasabah.id,
          petugas_id: petugas.id,
          jumlah: '5000',
          tanggal: today
        },
        {
          nasabah_id: nasabah.id,
          petugas_id: petugas.id,
          jumlah: '3000',
          tanggal: twoDaysAgo
        }
      ])
      .returning()
      .execute();

    return {
      nasabah,
      petugas,
      jenisSampah,
      transaksiSetoran: setoranResult,
      transaksiTarik: tarikResult,
      dates: { today, yesterday, twoDaysAgo }
    };
  };

  describe('getLaporanTransaksi', () => {
    it('should get transaction report for date range', async () => {
      const testData = await createTestData();
      
      const query: LaporanQuery = {
        start_date: testData.dates.yesterday,
        end_date: new Date('2024-01-04T00:00:00Z') // Include today's transactions
      };

      const result = await getLaporanTransaksi(query);

      expect(result.transaksi_setoran).toHaveLength(2); // today and yesterday
      expect(result.transaksi_tarik).toHaveLength(1); // today only
      expect(result.summary.total_setoran).toBe(17000); // 11000 + 6000
      expect(result.summary.total_tarik).toBe(5000);
      expect(result.summary.jumlah_transaksi_setoran).toBe(2);
      expect(result.summary.jumlah_transaksi_tarik).toBe(1);

      // Verify numeric conversion
      result.transaksi_setoran.forEach(t => {
        expect(typeof t.berat).toBe('number');
        expect(typeof t.nilai).toBe('number');
      });

      result.transaksi_tarik.forEach(t => {
        expect(typeof t.jumlah).toBe('number');
      });
    });

    it('should return empty report for date range with no transactions', async () => {
      const query: LaporanQuery = {
        start_date: new Date('2020-01-01'),
        end_date: new Date('2020-01-02')
      };

      const result = await getLaporanTransaksi(query);

      expect(result.transaksi_setoran).toHaveLength(0);
      expect(result.transaksi_tarik).toHaveLength(0);
      expect(result.summary.total_setoran).toBe(0);
      expect(result.summary.total_tarik).toBe(0);
      expect(result.summary.jumlah_transaksi_setoran).toBe(0);
      expect(result.summary.jumlah_transaksi_tarik).toBe(0);
    });
  });

  describe('getLaporanNasabah', () => {
    it('should get nasabah report with saldo calculations', async () => {
      const testData = await createTestData();
      
      const query: LaporanQuery = {
        start_date: testData.dates.yesterday,
        end_date: new Date('2024-01-04T00:00:00Z')
      };

      const result = await getLaporanNasabah(testData.nasabah.id, query);

      expect(result.nasabah).toBeDefined();
      expect(result.nasabah.id).toBe(testData.nasabah.id);
      expect(typeof result.nasabah.saldo).toBe('number');

      expect(result.transaksi_setoran).toHaveLength(2); // today and yesterday
      expect(result.transaksi_tarik).toHaveLength(1); // today only

      expect(result.summary.total_setoran).toBe(17000); // 11000 + 6000
      expect(result.summary.total_tarik).toBe(5000);
      expect(result.summary.saldo_awal).toBe(1000); // 4000 - 3000 (from twoDaysAgo)
      expect(result.summary.saldo_akhir).toBe(13000); // 1000 + 17000 - 5000
    });

    it('should calculate correct saldo_awal when no prior transactions', async () => {
      const testData = await createTestData();
      
      const query: LaporanQuery = {
        start_date: new Date('2023-12-01T00:00:00Z'),
        end_date: new Date('2023-12-31T23:59:59Z')
      };

      const result = await getLaporanNasabah(testData.nasabah.id, query);

      expect(result.summary.saldo_awal).toBe(0);
      expect(result.summary.total_setoran).toBe(0);
      expect(result.summary.total_tarik).toBe(0);
      expect(result.summary.saldo_akhir).toBe(0);
    });

    it('should throw error for non-existent nasabah', async () => {
      const query: LaporanQuery = {
        start_date: new Date(),
        end_date: new Date()
      };

      await expect(getLaporanNasabah(999, query)).rejects.toThrow(/nasabah not found/i);
    });
  });

  describe('generateNotaPenyetoran', () => {
    it('should generate nota for valid transaction', async () => {
      const testData = await createTestData();
      
      const result = await generateNotaPenyetoran(testData.transaksiSetoran[0].id);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.transaksi).toBeDefined();
      expect(result.data!.nasabah).toBeDefined();
      expect(result.data!.petugas).toBeDefined();
      expect(result.data!.jenis_sampah).toBeDefined();

      // Verify numeric conversions
      expect(typeof result.data!.transaksi.berat).toBe('number');
      expect(typeof result.data!.transaksi.nilai).toBe('number');
      expect(typeof result.data!.nasabah.saldo).toBe('number');
      expect(typeof result.data!.jenis_sampah.harga_beli).toBe('number');
      expect(typeof result.data!.jenis_sampah.harga_jual).toBe('number');

      // Verify data content
      expect(result.data!.transaksi.id).toBe(testData.transaksiSetoran[0].id);
      expect(result.data!.nasabah.id).toBe(testData.nasabah.id);
      expect(result.data!.petugas.id).toBe(testData.petugas.id);
      expect(result.data!.jenis_sampah.id).toBe(testData.jenisSampah.id);
    });

    it('should return failure for non-existent transaction', async () => {
      const result = await generateNotaPenyetoran(999);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Transaksi not found');
      expect(result.data).toBeUndefined();
    });
  });

  describe('generateBuktiPenarikan', () => {
    it('should generate bukti for valid transaction', async () => {
      const testData = await createTestData();
      
      const result = await generateBuktiPenarikan(testData.transaksiTarik[0].id);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.transaksi).toBeDefined();
      expect(result.data!.nasabah).toBeDefined();
      expect(result.data!.petugas).toBeDefined();

      // Verify numeric conversions
      expect(typeof result.data!.transaksi.jumlah).toBe('number');
      expect(typeof result.data!.nasabah.saldo).toBe('number');

      // Verify data content
      expect(result.data!.transaksi.id).toBe(testData.transaksiTarik[0].id);
      expect(result.data!.nasabah.id).toBe(testData.nasabah.id);
      expect(result.data!.petugas.id).toBe(testData.petugas.id);
    });

    it('should return failure for non-existent transaction', async () => {
      const result = await generateBuktiPenarikan(999);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Transaksi not found');
      expect(result.data).toBeUndefined();
    });
  });

  describe('date range filtering edge cases', () => {
    it('should handle same start and end date', async () => {
      const testData = await createTestData();
      
      const query: LaporanQuery = {
        start_date: testData.dates.today,
        end_date: testData.dates.today
      };

      const result = await getLaporanTransaksi(query);

      expect(result.transaksi_setoran).toHaveLength(1); // only today's transaction
      expect(result.transaksi_tarik).toHaveLength(1); // only today's transaction
    });

    it('should handle exact date boundaries', async () => {
      const testData = await createTestData();
      
      const query: LaporanQuery = {
        start_date: testData.dates.twoDaysAgo,
        end_date: testData.dates.yesterday
      };

      const result = await getLaporanTransaksi(query);

      expect(result.transaksi_setoran).toHaveLength(2); // twoDaysAgo and yesterday
      expect(result.transaksi_tarik).toHaveLength(1); // only twoDaysAgo
    });
  });
});