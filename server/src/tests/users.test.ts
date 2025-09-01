import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput, type UpdateUserInput } from '../schema';
import { getUsers, getUserById, createUser, updateUser, deleteUser } from '../handlers/users';
import { eq } from 'drizzle-orm';

const testUserInput: CreateUserInput = {
  role: 'admin',
  username: 'testuser',
  password: 'password123',
  nama: 'Test User',
  nik: '1234567890',
  alamat: 'Test Address',
  instansi: 'Test Institution'
};

const testNasabahInput: CreateUserInput = {
  role: 'nasabah',
  username: 'nasabah1',
  password: 'password123',
  nama: 'Nasabah Test',
  nik: '9876543210',
  alamat: 'Nasabah Address',
  instansi: 'Nasabah Institution'
};

describe('User Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createUser', () => {
    it('should create a user successfully', async () => {
      const result = await createUser(testUserInput);

      expect(result.id).toBeDefined();
      expect(result.role).toEqual('admin');
      expect(result.username).toEqual('testuser');
      expect(result.nama).toEqual('Test User');
      expect(result.nik).toEqual('1234567890');
      expect(result.alamat).toEqual('Test Address');
      expect(result.instansi).toEqual('Test Institution');
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
      expect(result).not.toHaveProperty('password');
    });

    it('should save user to database', async () => {
      const result = await createUser(testUserInput);

      const users = await db.select()
        .from(usersTable)
        .where(eq(usersTable.id, result.id))
        .execute();

      expect(users).toHaveLength(1);
      expect(users[0].username).toEqual('testuser');
      expect(users[0].role).toEqual('admin');
      expect(users[0].nama).toEqual('Test User');
      expect(users[0].password).toEqual('password123'); // In DB, password is stored
    });

    it('should create different user roles', async () => {
      const adminUser = await createUser(testUserInput);
      const nasabahUser = await createUser(testNasabahInput);

      expect(adminUser.role).toEqual('admin');
      expect(nasabahUser.role).toEqual('nasabah');
    });

    it('should reject duplicate username', async () => {
      await createUser(testUserInput);

      const duplicateInput = { ...testUserInput, nama: 'Different Name' };
      await expect(createUser(duplicateInput)).rejects.toThrow();
    });
  });

  describe('getUsers', () => {
    it('should return empty array when no users exist', async () => {
      const result = await getUsers();
      expect(result).toEqual([]);
    });

    it('should return all users without passwords', async () => {
      const user1 = await createUser(testUserInput);
      const user2 = await createUser(testNasabahInput);

      const result = await getUsers();

      expect(result).toHaveLength(2);
      expect(result[0]).not.toHaveProperty('password');
      expect(result[1]).not.toHaveProperty('password');
      
      const usernames = result.map(u => u.username);
      expect(usernames).toContain('testuser');
      expect(usernames).toContain('nasabah1');
    });

    it('should return users with all expected fields', async () => {
      await createUser(testUserInput);

      const result = await getUsers();
      const user = result[0];

      expect(user.id).toBeDefined();
      expect(user.role).toEqual('admin');
      expect(user.username).toEqual('testuser');
      expect(user.nama).toEqual('Test User');
      expect(user.nik).toEqual('1234567890');
      expect(user.alamat).toEqual('Test Address');
      expect(user.instansi).toEqual('Test Institution');
      expect(user.created_at).toBeInstanceOf(Date);
      expect(user.updated_at).toBeInstanceOf(Date);
    });
  });

  describe('getUserById', () => {
    it('should return null for non-existent user', async () => {
      const result = await getUserById(999);
      expect(result).toBeNull();
    });

    it('should return user without password', async () => {
      const createdUser = await createUser(testUserInput);

      const result = await getUserById(createdUser.id);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(createdUser.id);
      expect(result!.username).toEqual('testuser');
      expect(result!.role).toEqual('admin');
      expect(result).not.toHaveProperty('password');
    });

    it('should return correct user when multiple exist', async () => {
      const user1 = await createUser(testUserInput);
      const user2 = await createUser(testNasabahInput);

      const result = await getUserById(user2.id);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(user2.id);
      expect(result!.username).toEqual('nasabah1');
      expect(result!.role).toEqual('nasabah');
    });
  });

  describe('updateUser', () => {
    it('should update user fields successfully', async () => {
      const createdUser = await createUser(testUserInput);

      const updateInput: UpdateUserInput = {
        id: createdUser.id,
        nama: 'Updated Name',
        alamat: 'Updated Address'
      };

      const result = await updateUser(updateInput);

      expect(result.id).toEqual(createdUser.id);
      expect(result.nama).toEqual('Updated Name');
      expect(result.alamat).toEqual('Updated Address');
      expect(result.username).toEqual('testuser'); // Unchanged
      expect(result.role).toEqual('admin'); // Unchanged
      expect(result.updated_at.getTime()).toBeGreaterThan(createdUser.updated_at.getTime());
    });

    it('should update only provided fields', async () => {
      const createdUser = await createUser(testUserInput);

      const updateInput: UpdateUserInput = {
        id: createdUser.id,
        username: 'newusername'
      };

      const result = await updateUser(updateInput);

      expect(result.username).toEqual('newusername');
      expect(result.nama).toEqual('Test User'); // Unchanged
      expect(result.alamat).toEqual('Test Address'); // Unchanged
    });

    it('should update password when provided', async () => {
      const createdUser = await createUser(testUserInput);

      const updateInput: UpdateUserInput = {
        id: createdUser.id,
        password: 'newpassword123'
      };

      await updateUser(updateInput);

      // Check password was updated in database
      const dbUser = await db.select()
        .from(usersTable)
        .where(eq(usersTable.id, createdUser.id))
        .execute();

      expect(dbUser[0].password).toEqual('newpassword123');
    });

    it('should update role when provided', async () => {
      const createdUser = await createUser(testUserInput);

      const updateInput: UpdateUserInput = {
        id: createdUser.id,
        role: 'petugas'
      };

      const result = await updateUser(updateInput);

      expect(result.role).toEqual('petugas');
    });

    it('should throw error for non-existent user', async () => {
      const updateInput: UpdateUserInput = {
        id: 999,
        nama: 'Updated Name'
      };

      await expect(updateUser(updateInput)).rejects.toThrow(/not found/);
    });

    it('should reject duplicate username', async () => {
      const user1 = await createUser(testUserInput);
      const user2 = await createUser(testNasabahInput);

      const updateInput: UpdateUserInput = {
        id: user2.id,
        username: 'testuser' // user1's username
      };

      await expect(updateUser(updateInput)).rejects.toThrow();
    });
  });

  describe('deleteUser', () => {
    it('should delete existing user', async () => {
      const createdUser = await createUser(testUserInput);

      const result = await deleteUser(createdUser.id);

      expect(result.success).toBe(true);
      expect(result.message).toEqual('User deleted successfully');

      // Verify user is deleted
      const dbUser = await getUserById(createdUser.id);
      expect(dbUser).toBeNull();
    });

    it('should return false for non-existent user', async () => {
      const result = await deleteUser(999);

      expect(result.success).toBe(false);
      expect(result.message).toEqual('User with id 999 not found');
    });

    it('should delete correct user when multiple exist', async () => {
      const user1 = await createUser(testUserInput);
      const user2 = await createUser(testNasabahInput);

      const result = await deleteUser(user1.id);

      expect(result.success).toBe(true);

      // Verify correct user deleted and other remains
      const remainingUser = await getUserById(user2.id);
      expect(remainingUser).not.toBeNull();
      expect(remainingUser!.username).toEqual('nasabah1');

      const deletedUser = await getUserById(user1.id);
      expect(deletedUser).toBeNull();
    });
  });

  describe('error handling', () => {
    it('should handle database errors gracefully in getUsers', async () => {
      // Close database to simulate error
      await resetDB();
      
      await expect(getUsers()).rejects.toThrow();
    });

    it('should handle database errors gracefully in getUserById', async () => {
      // Close database to simulate error
      await resetDB();
      
      await expect(getUserById(1)).rejects.toThrow();
    });

    it('should handle database errors gracefully in createUser', async () => {
      // Close database to simulate error
      await resetDB();
      
      await expect(createUser(testUserInput)).rejects.toThrow();
    });
  });
});