import { db } from '../db';
import { usersTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type LoginInput, type AuthResponse } from '../schema';

export async function login(input: LoginInput): Promise<AuthResponse> {
  try {
    // Find user by username
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.username, input.username))
      .execute();

    if (users.length === 0) {
      return {
        success: false,
        message: 'Invalid username or password'
      };
    }

    const user = users[0];

    // Verify password using Bun's built-in password hashing
    const isValidPassword = await Bun.password.verify(input.password, user.password);

    if (!isValidPassword) {
      return {
        success: false,
        message: 'Invalid username or password'
      };
    }

    // Return success with user data (excluding password)
    const { password, ...userWithoutPassword } = user;
    
    return {
      success: true,
      user: userWithoutPassword,
      message: 'Login successful'
    };
  } catch (error) {
    console.error('Login failed:', error);
    throw error;
  }
}

export async function logout(): Promise<{ success: boolean; message: string }> {
  // In a stateless authentication system, logout is typically handled client-side
  // by removing the token/session data. This endpoint confirms the logout action.
  return {
    success: true,
    message: 'Logged out successfully'
  };
}