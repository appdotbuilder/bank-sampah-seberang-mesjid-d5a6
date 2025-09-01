import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { petugasTable, nasabahTable, jenisSampahTable, transaksiSetoranTable, transaksiTarikTable } from '../db/schema';
import { type CreatePetugasInput } from '../schema';
import { 
  getPetugas, 
  getPetugasById, 
  createPetugas, 
  updatePetugas, 
  deletePetugas 
} from '../handlers/petugas';
import { eq } from 'drizzle-orm';

// Test input data
const testPetugasInput: CreatePetugasInput = {
  kode: 'PTG001',
  nama: 'John Doe',
  nik: '1234567890123456',
  alamat: 'Jl. Test No. 1',
  instansi: 'Instansi Test'
};

const testPetugasInput2: CreatePetugasInput = {
  kode: 'PTG002',
  nama: 'Jane Smith',
  nik: '9876543210987654',
  alamat: 'Jl. Test No. 2',
  instansi: 'Instansi Test 2'
};

describe('getPetugas', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no petugas exist', async () => {
    const result = await getPetugas();
    expect(result).toEqual([]);
  });

  it('should return all petugas', async () => {
    // Create test petugas
    await createPetugas(testPetugasInput);
    await createPetugas(testPetugasInput2);

    const result = await getPetugas();

    expect(result).toHaveLength(2);
    expect(result[0].kode).toEqual('PTG001');
    expect(result[0].nama).toEqual('John Doe');
    expect(result[1].kode).toEqual('PTG002');
    expect(result[1].nama).toEqual('Jane Smith');
  });
});

describe('getPetugasById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null for non-existent petugas', async () => {
    const result = await getPetugasById(999);
    expect(result).toBeNull();
  });

  it('should return petugas by ID', async () => {
    const createdPetugas = await createPetugas(testPetugasInput);

    const result = await getPetugasById(createdPetugas.id);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdPetugas.id);
    expect(result!.kode).toEqual('PTG001');
    expect(result!.nama).toEqual('John Doe');
    expect(result!.nik).toEqual('1234567890123456');
    expect(result!.alamat).toEqual('Jl. Test No. 1');
    expect(result!.instansi).toEqual('Instansi Test');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });
});

describe('createPetugas', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a petugas successfully', async () => {
    const result = await createPetugas(testPetugasInput);

    expect(result.kode).toEqual('PTG001');
    expect(result.nama).toEqual('John Doe');
    expect(result.nik).toEqual('1234567890123456');
    expect(result.alamat).toEqual('Jl. Test No. 1');
    expect(result.instansi).toEqual('Instansi Test');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save petugas to database', async () => {
    const result = await createPetugas(testPetugasInput);

    const savedPetugas = await db.select()
      .from(petugasTable)
      .where(eq(petugasTable.id, result.id))
      .execute();

    expect(savedPetugas).toHaveLength(1);
    expect(savedPetugas[0].kode).toEqual('PTG001');
    expect(savedPetugas[0].nama).toEqual('John Doe');
    expect(savedPetugas[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error for duplicate kode', async () => {
    // Create first petugas
    await createPetugas(testPetugasInput);

    // Try to create second petugas with same kode
    const duplicateInput = { ...testPetugasInput, nama: 'Different Name' };

    await expect(createPetugas(duplicateInput)).rejects.toThrow(/already exists/i);
  });
});

describe('updatePetugas', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update petugas successfully', async () => {
    const createdPetugas = await createPetugas(testPetugasInput);

    const updateInput = {
      id: createdPetugas.id,
      nama: 'Updated Name',
      alamat: 'Updated Address'
    };

    const result = await updatePetugas(updateInput);

    expect(result.id).toEqual(createdPetugas.id);
    expect(result.nama).toEqual('Updated Name');
    expect(result.alamat).toEqual('Updated Address');
    expect(result.kode).toEqual('PTG001'); // Unchanged
    expect(result.nik).toEqual('1234567890123456'); // Unchanged
    expect(result.instansi).toEqual('Instansi Test'); // Unchanged
    expect(result.updated_at.getTime()).toBeGreaterThan(result.created_at.getTime());
  });

  it('should update only provided fields', async () => {
    const createdPetugas = await createPetugas(testPetugasInput);

    const updateInput = {
      id: createdPetugas.id,
      nama: 'Only Name Updated'
    };

    const result = await updatePetugas(updateInput);

    expect(result.nama).toEqual('Only Name Updated');
    expect(result.kode).toEqual('PTG001'); // Unchanged
    expect(result.alamat).toEqual('Jl. Test No. 1'); // Unchanged
  });

  it('should throw error for non-existent petugas', async () => {
    const updateInput = {
      id: 999,
      nama: 'Test'
    };

    await expect(updatePetugas(updateInput)).rejects.toThrow(/not found/i);
  });

  it('should throw error when updating to duplicate kode', async () => {
    const petugas1 = await createPetugas(testPetugasInput);
    const petugas2 = await createPetugas(testPetugasInput2);

    const updateInput = {
      id: petugas2.id,
      kode: 'PTG001' // Already exists for petugas1
    };

    await expect(updatePetugas(updateInput)).rejects.toThrow(/already exists/i);
  });

  it('should allow updating kode to same value', async () => {
    const createdPetugas = await createPetugas(testPetugasInput);

    const updateInput = {
      id: createdPetugas.id,
      kode: 'PTG001', // Same as existing
      nama: 'Updated Name'
    };

    const result = await updatePetugas(updateInput);

    expect(result.kode).toEqual('PTG001');
    expect(result.nama).toEqual('Updated Name');
  });
});

describe('deletePetugas', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete petugas successfully', async () => {
    const createdPetugas = await createPetugas(testPetugasInput);

    const result = await deletePetugas(createdPetugas.id);

    expect(result.success).toBe(true);
    expect(result.message).toEqual('Petugas deleted successfully');

    // Verify deletion
    const deletedPetugas = await db.select()
      .from(petugasTable)
      .where(eq(petugasTable.id, createdPetugas.id))
      .execute();

    expect(deletedPetugas).toHaveLength(0);
  });

  it('should throw error for non-existent petugas', async () => {
    await expect(deletePetugas(999)).rejects.toThrow(/not found/i);
  });

  it('should prevent deletion when petugas has existing setoran transactions', async () => {
    // Create prerequisites
    const petugas = await createPetugas(testPetugasInput);
    
    const nasabah = await db.insert(nasabahTable)
      .values({
        kode: 'NSB001',
        nama: 'Test Nasabah',
        nik: '1111111111111111',
        alamat: 'Test Address',
        instansi: 'Test Instansi',
        saldo: '0'
      })
      .returning()
      .execute();

    const jenisSampah = await db.insert(jenisSampahTable)
      .values({
        kode: 'JS001',
        nama: 'Plastic',
        harga_beli: '1000',
        harga_jual: '1200'
      })
      .returning()
      .execute();

    // Create transaction that references the petugas
    await db.insert(transaksiSetoranTable)
      .values({
        nasabah_id: nasabah[0].id,
        petugas_id: petugas.id,
        jenis_sampah_id: jenisSampah[0].id,
        berat: '5.5',
        nilai: '5500',
        tanggal: new Date()
      })
      .execute();

    await expect(deletePetugas(petugas.id)).rejects.toThrow(/existing transactions/i);
  });

  it('should prevent deletion when petugas has existing tarik transactions', async () => {
    // Create prerequisites
    const petugas = await createPetugas(testPetugasInput);
    
    const nasabah = await db.insert(nasabahTable)
      .values({
        kode: 'NSB001',
        nama: 'Test Nasabah',
        nik: '1111111111111111',
        alamat: 'Test Address',
        instansi: 'Test Instansi',
        saldo: '10000'
      })
      .returning()
      .execute();

    // Create transaction that references the petugas
    await db.insert(transaksiTarikTable)
      .values({
        nasabah_id: nasabah[0].id,
        petugas_id: petugas.id,
        jumlah: '5000',
        tanggal: new Date()
      })
      .execute();

    await expect(deletePetugas(petugas.id)).rejects.toThrow(/existing transactions/i);
  });

  it('should allow deletion when no transactions exist', async () => {
    const petugas = await createPetugas(testPetugasInput);

    // Verify no transactions exist
    const setoranTransactions = await db.select()
      .from(transaksiSetoranTable)
      .where(eq(transaksiSetoranTable.petugas_id, petugas.id))
      .execute();

    const tarikTransactions = await db.select()
      .from(transaksiTarikTable)
      .where(eq(transaksiTarikTable.petugas_id, petugas.id))
      .execute();

    expect(setoranTransactions).toHaveLength(0);
    expect(tarikTransactions).toHaveLength(0);

    // Should allow deletion
    const result = await deletePetugas(petugas.id);
    expect(result.success).toBe(true);
  });
});