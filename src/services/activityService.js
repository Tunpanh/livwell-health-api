import crypto from 'node:crypto';
import * as activityRepo from '../repositories/activityRepo.js';
import AppError from '../utils/AppError.js';
import { encryptMetadata, decryptMetadata } from '../utils/encryption.js';

function mapActivity(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    value: row.value,
    unit: row.unit,
    metadata: decryptMetadata(row.metadata),
    recordedAt: row.recorded_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createActivity(userId, payload) {
  const now = new Date().toISOString();
  const activity = {
    id: crypto.randomUUID(),
    user_id: userId,
    type: payload.type,
    value: payload.value,
    unit: payload.unit,
    metadata: encryptMetadata(payload.metadata),
    recorded_at: payload.recordedAt,
    created_at: now,
    updated_at: now,
  };

  const created = await activityRepo.createActivity(activity);
  return mapActivity(created);
}

export async function listActivities(currentUser, { userId, type, limit, offset }) {
  const targetUserId =
    currentUser.role === 'admin' && userId ? userId : currentUser.id;

  const rows = await activityRepo.listForUser({
    userId: targetUserId,
    type,
    limit,
    offset,
  });

  return rows.map(mapActivity);
}

export async function getActivityById(currentUser, id) {
  const row = await activityRepo.findById(id);
  if (!row) {
    throw new AppError('Activity not found', 404, 'ACTIVITY_NOT_FOUND');
  }

  if (currentUser.role !== 'admin' && row.user_id !== currentUser.id) {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  return mapActivity(row);
}

export async function deleteActivityById(currentUser, id) {
  const row = await activityRepo.findById(id);
  if (!row) {
    throw new AppError('Activity not found', 404, 'ACTIVITY_NOT_FOUND');
  }

  if (currentUser.role !== 'admin' && row.user_id !== currentUser.id) {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  await activityRepo.deleteById(id);
}

