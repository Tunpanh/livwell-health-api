import { jest } from '@jest/globals';
import AppError from '../../src/utils/AppError.js';

jest.unstable_mockModule('../../src/repositories/userRepo.js', () => ({
  findByEmail: jest.fn(),
  findById: jest.fn(),
  createUser: jest.fn(),
}));

const userRepo = await import('../../src/repositories/userRepo.js');
const authService = await import('../../src/services/authService.js');

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('throws EMAIL_IN_USE when email exists', async () => {
      userRepo.findByEmail.mockResolvedValue({ id: '1', email: 'a@b.com' });
      await expect(
        authService.register({
          email: 'a@b.com',
          password: 'password123',
          fullName: 'Test',
        }),
      ).rejects.toMatchObject({ code: 'EMAIL_IN_USE', statusCode: 409 });
      expect(userRepo.createUser).not.toHaveBeenCalled();
    });

    it('creates user and returns user + tokens when email is new', async () => {
      const newUser = {
        id: 'new-uuid',
        email: 'new@example.com',
        role: 'user',
        full_name: 'New User',
        password_hash: 'hash',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      userRepo.findByEmail.mockResolvedValue(null);
      userRepo.createUser.mockResolvedValue(newUser);
      userRepo.findById.mockResolvedValue(newUser);

      const result = await authService.register({
        email: 'new@example.com',
        password: 'SecurePass1!',
        fullName: 'New User',
      });

      expect(result.user).toMatchObject({
        email: 'new@example.com',
        role: 'user',
        fullName: 'New User',
      });
      expect(result.tokens.accessToken).toBeTruthy();
      expect(result.tokens.refreshToken).toBeTruthy();
      expect(result.tokens.expiresIn).toBe(15 * 60);
      expect(userRepo.createUser).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('throws INVALID_CREDENTIALS when user not found', async () => {
      userRepo.findByEmail.mockResolvedValue(null);
      await expect(
        authService.login({ email: 'nope@example.com', password: 'any' }),
      ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', statusCode: 401 });
    });

    it('returns user + tokens when password matches', async () => {
      const bcrypt = (await import('bcryptjs')).default;
      const hash = await bcrypt.hash('password', 12);
      const user = {
        id: 'uid',
        email: 'u@example.com',
        role: 'user',
        full_name: 'User',
        password_hash: hash,
      };
      userRepo.findByEmail.mockResolvedValue(user);

      const result = await authService.login({
        email: 'u@example.com',
        password: 'password',
      });
      expect(result.user).toMatchObject({ email: 'u@example.com', role: 'user' });
      expect(result.tokens.accessToken).toBeTruthy();
      expect(result.tokens.refreshToken).toBeTruthy();
    });
  });

  describe('refresh', () => {
    it('throws REFRESH_REQUIRED when token missing', async () => {
      await expect(authService.refresh(null)).rejects.toMatchObject({
        code: 'REFRESH_REQUIRED',
        statusCode: 400,
      });
      await expect(authService.refresh('')).rejects.toMatchObject({
        code: 'REFRESH_REQUIRED',
      });
    });
  });
});
