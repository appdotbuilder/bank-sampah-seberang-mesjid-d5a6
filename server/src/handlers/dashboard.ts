import { db } from '../db';
import { 
  nasabahTable, 
  petugasTable, 
  jenisSampahTable, 
  transaksiSetoranTable, 
  transaksiTarikTable, 
  transaksiPengepulTable 
} from '../db/schema';
import { type DashboardData } from '../schema';
import { sql, desc } from 'drizzle-orm';

export async function getDashboardData(): Promise<DashboardData> {
  try {
    // Get basic counts
    const totalNasabah = await db.select({ count: sql<number>`count(*)` }).from(nasabahTable);
    const totalPetugas = await db.select({ count: sql<number>`count(*)` }).from(petugasTable);
    const totalJenisSampah = await db.select({ count: sql<number>`count(*)` }).from(jenisSampahTable);
    const totalTransaksiSetoran = await db.select({ count: sql<number>`count(*)` }).from(transaksiSetoranTable);

    // Get saldo total
    const totalSaldoResult = await db.select({ 
      total: sql<string>`coalesce(sum(${nasabahTable.saldo}), 0)` 
    }).from(nasabahTable);

    // Get setoran total berat
    const totalSetoranBeratResult = await db.select({ 
      total: sql<string>`coalesce(sum(${transaksiSetoranTable.berat}), 0)` 
    }).from(transaksiSetoranTable);

    // Get pengepul total berat
    const totalPengepulBeratResult = await db.select({ 
      total: sql<string>`coalesce(sum(${transaksiPengepulTable.berat}), 0)` 
    }).from(transaksiPengepulTable);

    // Get total nilai setoran
    const totalNilaiSetoranResult = await db.select({ 
      total: sql<string>`coalesce(sum(${transaksiSetoranTable.nilai}), 0)` 
    }).from(transaksiSetoranTable);

    // Get total from pengepul
    const totalPengepulResult = await db.select({ 
      total: sql<string>`coalesce(sum(${transaksiPengepulTable.total}), 0)` 
    }).from(transaksiPengepulTable);

    // Get recent transaksi tarik
    const recentTransaksiTarikResult = await db.select()
      .from(transaksiTarikTable)
      .orderBy(desc(transaksiTarikTable.created_at))
      .limit(10);

    // Calculate derived values
    const totalSetoranBerat = parseFloat(totalSetoranBeratResult[0]?.total || '0');
    const totalPengepulBerat = parseFloat(totalPengepulBeratResult[0]?.total || '0');
    const totalStokSampah = totalSetoranBerat - totalPengepulBerat;

    const totalNilaiSetoran = parseFloat(totalNilaiSetoranResult[0]?.total || '0');
    const totalPengepul = parseFloat(totalPengepulResult[0]?.total || '0');
    const keuntungan = totalPengepul - totalNilaiSetoran;

    // Convert numeric fields from strings to numbers
    const recentTransaksiTarik = recentTransaksiTarikResult.map((transaksi: any) => ({
      ...transaksi,
      jumlah: parseFloat(transaksi.jumlah)
    }));

    return {
      total_nasabah: Number(totalNasabah[0]?.count || 0),
      total_petugas: Number(totalPetugas[0]?.count || 0),
      total_jenis_sampah: Number(totalJenisSampah[0]?.count || 0),
      total_transaksi_setoran: Number(totalTransaksiSetoran[0]?.count || 0),
      total_saldo_nasabah: parseFloat(totalSaldoResult[0]?.total || '0'),
      total_stok_sampah: totalStokSampah,
      total_sampah_terkirim: totalPengepulBerat,
      keuntungan: keuntungan,
      recent_transaksi_tarik: recentTransaksiTarik
    };
  } catch (error) {
    console.error('Dashboard data fetch failed:', error);
    throw error;
  }
}