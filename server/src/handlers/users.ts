import { db } from '../db';
import { usersTable } from '../db/schema';
import { type User, type CreateUserInput, type UpdateUserInput } from '../schema';
import { eq } from 'drizzle-orm';

export async function getUsers(): Promise<Omit<User, 'password'>[]> {
  try {
    const results = await db.select({
      id: usersTable.id,
      role: usersTable.role,
      username: usersTable.username,
      nama: usersTable.nama,
      nik: usersTable.nik,
      alamat: usersTable.alamat,
      instansi: usersTable.instansi,
      created_at: usersTable.created_at,
      updated_at: usersTable.updated_at
    })
    .from(usersTable)
    .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch users:', error);
    throw error;
  }
}

export async function getUserById(id: number): Promise<Omit<User, 'password'> | null> {
  try {
    const results = await db.select({
      id: usersTable.id,
      role: usersTable.role,
      username: usersTable.username,
      nama: usersTable.nama,
      nik: usersTable.nik,
      alamat: usersTable.alamat,
      instansi: usersTable.instansi,
      created_at: usersTable.created_at,
      updated_at: usersTable.updated_at
    })
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .execute();

    return results[0] || null;
  } catch (error) {
    console.error('Failed to fetch user by ID:', error);
    throw error;
  }
}

export async function createUser(input: CreateUserInput): Promise<Omit<User, 'password'>> {
  try {
    // In a real application, you would hash the password here
    // const hashedPassword = await bcrypt.hash(input.password, 10);
    
    const results = await db.insert(usersTable)
      .values({
        role: input.role,
        username: input.username,
        password: input.password, // Should be hashed in production
        nama: input.nama,
        nik: input.nik,
        alamat: input.alamat,
        instansi: input.instansi
      })
      .returning({
        id: usersTable.id,
        role: usersTable.role,
        username: usersTable.username,
        nama: usersTable.nama,
        nik: usersTable.nik,
        alamat: usersTable.alamat,
        instansi: usersTable.instansi,
        created_at: usersTable.created_at,
        updated_at: usersTable.updated_at
      })
      .execute();

    return results[0];
  } catch (error) {
    console.error('User creation failed:', error);
    throw error;
  }
}

export async function updateUser(input: UpdateUserInput): Promise<Omit<User, 'password'>> {
  try {
    // Build update object only with provided fields
    const updateData: any = {};
    
    if (input.role !== undefined) updateData.role = input.role;
    if (input.username !== undefined) updateData.username = input.username;
    if (input.password !== undefined) {
      // In production, hash the password here
      // updateData.password = await bcrypt.hash(input.password, 10);
      updateData.password = input.password;
    }
    if (input.nama !== undefined) updateData.nama = input.nama;
    if (input.nik !== undefined) updateData.nik = input.nik;
    if (input.alamat !== undefined) updateData.alamat = input.alamat;
    if (input.instansi !== undefined) updateData.instansi = input.instansi;
    
    // Always update the updated_at timestamp
    updateData.updated_at = new Date();

    const results = await db.update(usersTable)
      .set(updateData)
      .where(eq(usersTable.id, input.id))
      .returning({
        id: usersTable.id,
        role: usersTable.role,
        username: usersTable.username,
        nama: usersTable.nama,
        nik: usersTable.nik,
        alamat: usersTable.alamat,
        instansi: usersTable.instansi,
        created_at: usersTable.created_at,
        updated_at: usersTable.updated_at
      })
      .execute();

    if (results.length === 0) {
      throw new Error(`User with id ${input.id} not found`);
    }

    return results[0];
  } catch (error) {
    console.error('User update failed:', error);
    throw error;
  }
}

export async function deleteUser(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const results = await db.delete(usersTable)
      .where(eq(usersTable.id, id))
      .returning({ id: usersTable.id })
      .execute();

    if (results.length === 0) {
      return {
        success: false,
        message: `User with id ${id} not found`
      };
    }

    return {
      success: true,
      message: 'User deleted successfully'
    };
  } catch (error) {
    console.error('User deletion failed:', error);
    throw error;
  }
}