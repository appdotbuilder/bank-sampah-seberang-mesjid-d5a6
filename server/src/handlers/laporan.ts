import { db } from '../db';
import { 
  transaksiSetoranTable, 
  transaksiTarikTable, 
  nasabahTable, 
  petugasTable, 
  jenisSampahTable 
} from '../db/schema';
import { type LaporanQuery, type TransaksiSetoran, type TransaksiTarik, type Nasabah } from '../schema';
import { gte, lte, and, eq, sum, count, lt } from 'drizzle-orm';
import { SQL } from 'drizzle-orm';

export async function getLaporanTransaksi(query: LaporanQuery): Promise<{
    transaksi_setoran: TransaksiSetoran[];
    transaksi_tarik: TransaksiTarik[];
    summary: {
        total_setoran: number;
        total_tarik: number;
        jumlah_transaksi_setoran: number;
        jumlah_transaksi_tarik: number;
    };
}> {
    try {
        // Build conditions for date range
        const conditions: SQL<unknown>[] = [
            gte(transaksiSetoranTable.tanggal, query.start_date),
            lte(transaksiSetoranTable.tanggal, query.end_date)
        ];

        // Get transaksi setoran within date range
        const setoranResults = await db.select()
            .from(transaksiSetoranTable)
            .where(and(...conditions))
            .execute();

        // Get transaksi tarik within date range
        const tarikConditions: SQL<unknown>[] = [
            gte(transaksiTarikTable.tanggal, query.start_date),
            lte(transaksiTarikTable.tanggal, query.end_date)
        ];

        const tarikResults = await db.select()
            .from(transaksiTarikTable)
            .where(and(...tarikConditions))
            .execute();

        // Convert numeric fields to numbers
        const transaksi_setoran = setoranResults.map(row => ({
            ...row,
            berat: parseFloat(row.berat),
            nilai: parseFloat(row.nilai)
        }));

        const transaksi_tarik = tarikResults.map(row => ({
            ...row,
            jumlah: parseFloat(row.jumlah)
        }));

        // Calculate summary
        const total_setoran = transaksi_setoran.reduce((sum, t) => sum + t.nilai, 0);
        const total_tarik = transaksi_tarik.reduce((sum, t) => sum + t.jumlah, 0);

        return {
            transaksi_setoran,
            transaksi_tarik,
            summary: {
                total_setoran,
                total_tarik,
                jumlah_transaksi_setoran: transaksi_setoran.length,
                jumlah_transaksi_tarik: transaksi_tarik.length
            }
        };
    } catch (error) {
        console.error('Failed to get laporan transaksi:', error);
        throw error;
    }
}

export async function getLaporanNasabah(nasabah_id: number, query: LaporanQuery): Promise<{
    nasabah: Nasabah;
    transaksi_setoran: TransaksiSetoran[];
    transaksi_tarik: TransaksiTarik[];
    summary: {
        total_setoran: number;
        total_tarik: number;
        saldo_awal: number;
        saldo_akhir: number;
    };
}> {
    try {
        // Get nasabah details
        const nasabahResults = await db.select()
            .from(nasabahTable)
            .where(eq(nasabahTable.id, nasabah_id))
            .execute();

        if (nasabahResults.length === 0) {
            throw new Error('Nasabah not found');
        }

        const nasabah = {
            ...nasabahResults[0],
            saldo: parseFloat(nasabahResults[0].saldo)
        };

        // Get transaksi setoran for nasabah within date range
        const setoranConditions: SQL<unknown>[] = [
            eq(transaksiSetoranTable.nasabah_id, nasabah_id),
            gte(transaksiSetoranTable.tanggal, query.start_date),
            lte(transaksiSetoranTable.tanggal, query.end_date)
        ];

        const setoranResults = await db.select()
            .from(transaksiSetoranTable)
            .where(and(...setoranConditions))
            .execute();

        // Get transaksi tarik for nasabah within date range
        const tarikConditions: SQL<unknown>[] = [
            eq(transaksiTarikTable.nasabah_id, nasabah_id),
            gte(transaksiTarikTable.tanggal, query.start_date),
            lte(transaksiTarikTable.tanggal, query.end_date)
        ];

        const tarikResults = await db.select()
            .from(transaksiTarikTable)
            .where(and(...tarikConditions))
            .execute();

        // Convert numeric fields
        const transaksi_setoran = setoranResults.map(row => ({
            ...row,
            berat: parseFloat(row.berat),
            nilai: parseFloat(row.nilai)
        }));

        const transaksi_tarik = tarikResults.map(row => ({
            ...row,
            jumlah: parseFloat(row.jumlah)
        }));

        // Calculate saldo before start_date
        const setoranBeforeConditions: SQL<unknown>[] = [
            eq(transaksiSetoranTable.nasabah_id, nasabah_id),
            lt(transaksiSetoranTable.tanggal, query.start_date)
        ];

        const setoranBeforeResults = await db.select()
            .from(transaksiSetoranTable)
            .where(and(...setoranBeforeConditions))
            .execute();

        const tarikBeforeConditions: SQL<unknown>[] = [
            eq(transaksiTarikTable.nasabah_id, nasabah_id),
            lt(transaksiTarikTable.tanggal, query.start_date)
        ];

        const tarikBeforeResults = await db.select()
            .from(transaksiTarikTable)
            .where(and(...tarikBeforeConditions))
            .execute();

        const total_setoran_before = setoranBeforeResults.reduce((sum, t) => sum + parseFloat(t.nilai), 0);
        const total_tarik_before = tarikBeforeResults.reduce((sum, t) => sum + parseFloat(t.jumlah), 0);
        const saldo_awal = total_setoran_before - total_tarik_before;

        // Calculate totals for the period
        const total_setoran = transaksi_setoran.reduce((sum, t) => sum + t.nilai, 0);
        const total_tarik = transaksi_tarik.reduce((sum, t) => sum + t.jumlah, 0);
        const saldo_akhir = saldo_awal + total_setoran - total_tarik;

        return {
            nasabah,
            transaksi_setoran,
            transaksi_tarik,
            summary: {
                total_setoran,
                total_tarik,
                saldo_awal,
                saldo_akhir
            }
        };
    } catch (error) {
        console.error('Failed to get laporan nasabah:', error);
        throw error;
    }
}

export async function generateNotaPenyetoran(transaksi_id: number): Promise<{
    success: boolean;
    data?: {
        transaksi: TransaksiSetoran;
        nasabah: Nasabah;
        petugas: any;
        jenis_sampah: any;
    };
    message?: string;
}> {
    try {
        // Get transaction with joins
        const results = await db.select()
            .from(transaksiSetoranTable)
            .innerJoin(nasabahTable, eq(transaksiSetoranTable.nasabah_id, nasabahTable.id))
            .innerJoin(petugasTable, eq(transaksiSetoranTable.petugas_id, petugasTable.id))
            .innerJoin(jenisSampahTable, eq(transaksiSetoranTable.jenis_sampah_id, jenisSampahTable.id))
            .where(eq(transaksiSetoranTable.id, transaksi_id))
            .execute();

        if (results.length === 0) {
            return {
                success: false,
                message: 'Transaksi not found'
            };
        }

        const result = results[0];

        const data = {
            transaksi: {
                ...result.transaksi_setoran,
                berat: parseFloat(result.transaksi_setoran.berat),
                nilai: parseFloat(result.transaksi_setoran.nilai)
            },
            nasabah: {
                ...result.nasabah,
                saldo: parseFloat(result.nasabah.saldo)
            },
            petugas: result.petugas,
            jenis_sampah: {
                ...result.jenis_sampah,
                harga_beli: parseFloat(result.jenis_sampah.harga_beli),
                harga_jual: parseFloat(result.jenis_sampah.harga_jual)
            }
        };

        return {
            success: true,
            data
        };
    } catch (error) {
        console.error('Failed to generate nota penyetoran:', error);
        return {
            success: false,
            message: 'Failed to generate nota penyetoran'
        };
    }
}

export async function generateBuktiPenarikan(transaksi_id: number): Promise<{
    success: boolean;
    data?: {
        transaksi: TransaksiTarik;
        nasabah: Nasabah;
        petugas: any;
    };
    message?: string;
}> {
    try {
        // Get transaction with joins
        const results = await db.select()
            .from(transaksiTarikTable)
            .innerJoin(nasabahTable, eq(transaksiTarikTable.nasabah_id, nasabahTable.id))
            .innerJoin(petugasTable, eq(transaksiTarikTable.petugas_id, petugasTable.id))
            .where(eq(transaksiTarikTable.id, transaksi_id))
            .execute();

        if (results.length === 0) {
            return {
                success: false,
                message: 'Transaksi not found'
            };
        }

        const result = results[0];

        const data = {
            transaksi: {
                ...result.transaksi_tarik,
                jumlah: parseFloat(result.transaksi_tarik.jumlah)
            },
            nasabah: {
                ...result.nasabah,
                saldo: parseFloat(result.nasabah.saldo)
            },
            petugas: result.petugas
        };

        return {
            success: true,
            data
        };
    } catch (error) {
        console.error('Failed to generate bukti penarikan:', error);
        return {
            success: false,
            message: 'Failed to generate bukti penarikan'
        };
    }
}