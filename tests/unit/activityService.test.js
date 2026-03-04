import { jest } from '@jest/globals';

jest.unstable_mockModule('../../src/repositories/activityRepo.js', () => ({
  createActivity: jest.fn(),
  findById: jest.fn(),
  deleteById: jest.fn(),
  listForUser: jest.fn(),
}));

const activityRepo = await import('../../src/repositories/activityRepo.js');
const activityService = await import('../../src/services/activityService.js');

describe('activityService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const user = { id: 'user-1', role: 'user' };
  const admin = { id: 'admin-1', role: 'admin' };

  describe('getActivityById', () => {
    it('throws ACTIVITY_NOT_FOUND when id does not exist', async () => {
      activityRepo.findById.mockResolvedValue(null);
      await expect(
        activityService.getActivityById(user, 'non-existent-id'),
      ).rejects.toMatchObject({ code: 'ACTIVITY_NOT_FOUND', statusCode: 404 });
    });

    it('throws FORBIDDEN when user tries to access another user activity', async () => {
      activityRepo.findById.mockResolvedValue({
        id: 'a1',
        user_id: 'other-user',
        type: 'steps',
        value: 1000,
        unit: 'count',
        metadata: null,
        recorded_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      await expect(
        activityService.getActivityById(user, 'a1'),
      ).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
    });

    it('returns activity when owner requests it', async () => {
      const row = {
        id: 'a1',
        user_id: user.id,
        type: 'steps',
        value: 5000,
        unit: 'count',
        metadata: null,
        recorded_at: '2025-01-01T12:00:00.000Z',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      activityRepo.findById.mockResolvedValue(row);
      const result = await activityService.getActivityById(user, 'a1');
      expect(result).toMatchObject({
        id: 'a1',
        userId: user.id,
        type: 'steps',
        value: 5000,
        unit: 'count',
        recordedAt: '2025-01-01T12:00:00.000Z',
      });
    });

    it('allows admin to get any user activity', async () => {
      const row = {
        id: 'a1',
        user_id: 'other-user',
        type: 'sleep',
        value: 7,
        unit: 'hours',
        metadata: null,
        recorded_at: '2025-01-01T12:00:00.000Z',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      activityRepo.findById.mockResolvedValue(row);
      const result = await activityService.getActivityById(admin, 'a1');
      expect(result.userId).toBe('other-user');
    });
  });

  describe('deleteActivityById', () => {
    it('throws ACTIVITY_NOT_FOUND when id does not exist', async () => {
      activityRepo.findById.mockResolvedValue(null);
      await expect(
        activityService.deleteActivityById(user, 'nope'),
      ).rejects.toMatchObject({ code: 'ACTIVITY_NOT_FOUND', statusCode: 404 });
    });

    it('calls deleteById when user owns activity', async () => {
      activityRepo.findById.mockResolvedValue({
        id: 'a1',
        user_id: user.id,
        type: 'steps',
        value: 1,
        unit: 'count',
        metadata: null,
        recorded_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      activityRepo.deleteById.mockResolvedValue(1);
      await activityService.deleteActivityById(user, 'a1');
      expect(activityRepo.deleteById).toHaveBeenCalledWith('a1');
    });
  });

  describe('listActivities', () => {
    it('uses current user id for non-admin', async () => {
      activityRepo.listForUser.mockResolvedValue([]);
      await activityService.listActivities(user, { userId: 'other-id', type: null, limit: 10, offset: 0 });
      expect(activityRepo.listForUser).toHaveBeenCalledWith(
        expect.objectContaining({ userId: user.id }),
      );
    });

    it('uses query userId for admin', async () => {
      activityRepo.listForUser.mockResolvedValue([]);
      await activityService.listActivities(admin, { userId: 'target-user', type: 'steps', limit: 10, offset: 0 });
      expect(activityRepo.listForUser).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'target-user', type: 'steps' }),
      );
    });
  });
});
