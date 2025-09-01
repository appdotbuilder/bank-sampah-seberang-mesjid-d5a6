import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type LoginInput } from '../schema';
import { login, logout } from '../handlers/auth';

describe('auth handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('login', () => {
    beforeEach(async () => {
      // Create test user with hashed password
      const hashedPassword = await Bun.password.hash('testpassword123');
      await db.insert(usersTable).values({
        role: 'admin',
        username: 'testuser',
        password: hashedPassword,
        nama: 'Test User',
        nik: '1234567890',
        alamat: 'Test Address',
        instansi: 'Test Institution'
      }).execute();
    });

    it('should authenticate user with correct credentials', async () => {
      const input: LoginInput = {
        username: 'testuser',
        password: 'testpassword123'
      };

      const result = await login(input);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Login successful');
      expect(result.user).toBeDefined();
      expect(result.user?.username).toBe('testuser');
      expect(result.user?.nama).toBe('Test User');
      expect(result.user?.role).toBe('admin');
      expect(result.user?.id).toBeDefined();
      expect(result.user?.created_at).toBeInstanceOf(Date);
      expect(result.user?.updated_at).toBeInstanceOf(Date);
      // Ensure password is not included in response
      expect((result.user as any)?.password).toBeUndefined();
    });

    it('should reject authentication with incorrect password', async () => {
      const input: LoginInput = {
        username: 'testuser',
        password: 'wrongpassword'
      };

      const result = await login(input);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid username or password');
      expect(result.user).toBeUndefined();
    });

    it('should reject authentication with non-existent username', async () => {
      const input: LoginInput = {
        username: 'nonexistentuser',
        password: 'testpassword123'
      };

      const result = await login(input);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid username or password');
      expect(result.user).toBeUndefined();
    });

    it('should authenticate different user roles correctly', async () => {
      // Create petugas user
      const hashedPassword = await Bun.password.hash('petugaspass');
      await db.insert(usersTable).values({
        role: 'petugas',
        username: 'petugas1',
        password: hashedPassword,
        nama: 'Petugas User',
        nik: '0987654321',
        alamat: 'Petugas Address',
        instansi: 'Petugas Institution'
      }).execute();

      const input: LoginInput = {
        username: 'petugas1',
        password: 'petugaspass'
      };

      const result = await login(input);

      expect(result.success).toBe(true);
      expect(result.user?.role).toBe('petugas');
      expect(result.user?.username).toBe('petugas1');
      expect(result.user?.nama).toBe('Petugas User');
    });

    it('should handle case sensitivity in username', async () => {
      const input: LoginInput = {
        username: 'TESTUSER', // Different case
        password: 'testpassword123'
      };

      const result = await login(input);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid username or password');
    });

    it('should reject empty password', async () => {
      const input: LoginInput = {
        username: 'testuser',
        password: ''
      };

      const result = await login(input);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid username or password');
    });
  });

  describe('logout', () => {
    it('should return success message for logout', async () => {
      const result = await logout();

      expect(result.success).toBe(true);
      expect(result.message).toBe('Logged out successfully');
    });

    it('should be callable multiple times without error', async () => {
      const result1 = await logout();
      const result2 = await logout();

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
      expect(result1.message).toBe('Logged out successfully');
      expect(result2.message).toBe('Logged out successfully');
    });
  });
});