import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  nasabahTable, 
  petugasTable, 
  jenisSampahTable, 
  transaksiSetoranTable, 
  transaksiTarikTable, 
  transaksiPengepulTable,
  pengepulTable 
} from '../db/schema';
import { getDashboardData } from '../handlers/dashboard';

describe('getDashboardData', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return zero values for empty database', async () => {
    const result = await getDashboardData();

    expect(result.total_nasabah).toBe(0);
    expect(result.total_petugas).toBe(0);
    expect(result.total_jenis_sampah).toBe(0);
    expect(result.total_transaksi_setoran).toBe(0);
    expect(result.total_saldo_nasabah).toBe(0);
    expect(result.total_stok_sampah).toBe(0);
    expect(result.total_sampah_terkirim).toBe(0);
    expect(result.keuntungan).toBe(0);
    expect(result.recent_transaksi_tarik).toHaveLength(0);
  });

  it('should calculate dashboard statistics correctly with data', async () => {
    // Create test data
    const nasabahResult = await db.insert(nasabahTable).values([
      {
        kode: 'N001',
        nama: 'Nasabah 1',
        nik: '1234567890',
        alamat: 'Alamat 1',
        instansi: 'Instansi 1',
        saldo: '1000.00'
      },
      {
        kode: 'N002',
        nama: 'Nasabah 2',
        nik: '1234567891',
        alamat: 'Alamat 2',
        instansi: 'Instansi 2',
        saldo: '2000.00'
      }
    ]).returning().execute();

    const petugasResult = await db.insert(petugasTable).values([
      {
        kode: 'P001',
        nama: 'Petugas 1',
        nik: '2234567890',
        alamat: 'Alamat P1',
        instansi: 'Instansi P1'
      },
      {
        kode: 'P002',
        nama: 'Petugas 2',
        nik: '2234567891',
        alamat: 'Alamat P2',
        instansi: 'Instansi P2'
      }
    ]).returning().execute();

    const jenisSampahResult = await db.insert(jenisSampahTable).values([
      {
        kode: 'JS001',
        nama: 'Plastik',
        harga_beli: '5000.00',
        harga_jual: '6000.00'
      },
      {
        kode: 'JS002',
        nama: 'Kertas',
        harga_beli: '3000.00',
        harga_jual: '4000.00'
      }
    ]).returning().execute();

    const pengepulResult = await db.insert(pengepulTable).values({
      kode: 'PG001',
      nama: 'Pengepul 1',
      alamat: 'Alamat Pengepul 1'
    }).returning().execute();

    // Create transaksi setoran
    await db.insert(transaksiSetoranTable).values([
      {
        nasabah_id: nasabahResult[0].id,
        petugas_id: petugasResult[0].id,
        jenis_sampah_id: jenisSampahResult[0].id,
        berat: '10.00',
        nilai: '50000.00',
        tanggal: new Date()
      },
      {
        nasabah_id: nasabahResult[1].id,
        petugas_id: petugasResult[1].id,
        jenis_sampah_id: jenisSampahResult[1].id,
        berat: '5.00',
        nilai: '15000.00',
        tanggal: new Date()
      }
    ]).execute();

    // Create transaksi tarik
    await db.insert(transaksiTarikTable).values([
      {
        nasabah_id: nasabahResult[0].id,
        petugas_id: petugasResult[0].id,
        jumlah: '10000.00',
        tanggal: new Date()
      },
      {
        nasabah_id: nasabahResult[1].id,
        petugas_id: petugasResult[1].id,
        jumlah: '5000.00',
        tanggal: new Date()
      }
    ]).execute();

    // Create transaksi pengepul
    await db.insert(transaksiPengepulTable).values({
      pengepul_id: pengepulResult[0].id,
      jenis_sampah_id: jenisSampahResult[0].id,
      berat: '8.00',
      harga_jual: '6000.00',
      total: '48000.00',
      tanggal: new Date()
    }).execute();

    const result = await getDashboardData();

    // Verify counts
    expect(result.total_nasabah).toBe(2);
    expect(result.total_petugas).toBe(2);
    expect(result.total_jenis_sampah).toBe(2);
    expect(result.total_transaksi_setoran).toBe(2);

    // Verify calculations
    expect(result.total_saldo_nasabah).toBe(3000); // 1000 + 2000
    expect(result.total_stok_sampah).toBe(7); // (10 + 5) - 8 = 7
    expect(result.total_sampah_terkirim).toBe(8); // 8
    expect(result.keuntungan).toBe(-17000); // 48000 - 65000 = -17000

    // Verify recent transaksi tarik
    expect(result.recent_transaksi_tarik).toHaveLength(2);
    expect(typeof result.recent_transaksi_tarik[0].jumlah).toBe('number');
  });

  it('should handle calculations with no transaksi pengepul', async () => {
    // Create minimal test data without transaksi pengepul
    const nasabahResult = await db.insert(nasabahTable).values({
      kode: 'N001',
      nama: 'Nasabah 1',
      nik: '1234567890',
      alamat: 'Alamat 1',
      instansi: 'Instansi 1',
      saldo: '500.00'
    }).returning().execute();

    const petugasResult = await db.insert(petugasTable).values({
      kode: 'P001',
      nama: 'Petugas 1',
      nik: '2234567890',
      alamat: 'Alamat P1',
      instansi: 'Instansi P1'
    }).returning().execute();

    const jenisSampahResult = await db.insert(jenisSampahTable).values({
      kode: 'JS001',
      nama: 'Plastik',
      harga_beli: '5000.00',
      harga_jual: '6000.00'
    }).returning().execute();

    // Create transaksi setoran only
    await db.insert(transaksiSetoranTable).values({
      nasabah_id: nasabahResult[0].id,
      petugas_id: petugasResult[0].id,
      jenis_sampah_id: jenisSampahResult[0].id,
      berat: '10.00',
      nilai: '50000.00',
      tanggal: new Date()
    }).execute();

    const result = await getDashboardData();

    expect(result.total_saldo_nasabah).toBe(500);
    expect(result.total_stok_sampah).toBe(10); // 10 - 0 = 10
    expect(result.total_sampah_terkirim).toBe(0);
    expect(result.keuntungan).toBe(-50000); // 0 - 50000 = -50000
  });

  it('should limit recent transaksi tarik to 10 records', async () => {
    // Create test data
    const nasabahResult = await db.insert(nasabahTable).values({
      kode: 'N001',
      nama: 'Nasabah 1',
      nik: '1234567890',
      alamat: 'Alamat 1',
      instansi: 'Instansi 1',
      saldo: '1000.00'
    }).returning().execute();

    const petugasResult = await db.insert(petugasTable).values({
      kode: 'P001',
      nama: 'Petugas 1',
      nik: '2234567890',
      alamat: 'Alamat P1',
      instansi: 'Instansi P1'
    }).returning().execute();

    // Create 15 transaksi tarik - insert them one by one to ensure proper created_at ordering
    for (let i = 0; i < 15; i++) {
      await db.insert(transaksiTarikTable).values({
        nasabah_id: nasabahResult[0].id,
        petugas_id: petugasResult[0].id,
        jumlah: `${(i + 1) * 1000}.00`,
        tanggal: new Date()
      }).execute();
      
      // Small delay to ensure different created_at timestamps
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    const result = await getDashboardData();

    // Should only return 10 most recent
    expect(result.recent_transaksi_tarik).toHaveLength(10);
    
    // Should be ordered by created_at descending (most recent first)
    // The last inserted records should have higher amounts
    const amounts = result.recent_transaksi_tarik.map(t => t.jumlah);
    expect(amounts[0]).toBeGreaterThanOrEqual(amounts[amounts.length - 1]);
  });

  it('should convert all numeric fields correctly', async () => {
    // Create test data with specific numeric values
    const nasabahResult = await db.insert(nasabahTable).values({
      kode: 'N001',
      nama: 'Nasabah 1',
      nik: '1234567890',
      alamat: 'Alamat 1',
      instansi: 'Instansi 1',
      saldo: '1234.56'
    }).returning().execute();

    const petugasResult = await db.insert(petugasTable).values({
      kode: 'P001',
      nama: 'Petugas 1',
      nik: '2234567890',
      alamat: 'Alamat P1',
      instansi: 'Instansi P1'
    }).returning().execute();

    await db.insert(transaksiTarikTable).values({
      nasabah_id: nasabahResult[0].id,
      petugas_id: petugasResult[0].id,
      jumlah: '987.65',
      tanggal: new Date()
    }).execute();

    const result = await getDashboardData();

    // Verify numeric type conversions
    expect(typeof result.total_saldo_nasabah).toBe('number');
    expect(typeof result.total_stok_sampah).toBe('number');
    expect(typeof result.total_sampah_terkirim).toBe('number');
    expect(typeof result.keuntungan).toBe('number');
    
    expect(result.total_saldo_nasabah).toBe(1234.56);
    expect(result.recent_transaksi_tarik[0].jumlah).toBe(987.65);
    expect(typeof result.recent_transaksi_tarik[0].jumlah).toBe('number');
  });
});