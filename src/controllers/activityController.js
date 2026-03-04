import * as activityService from '../services/activityService.js';

export async function createActivity(req, res, next) {
  try {
    const payload = {
      type: req.body.type,
      value: req.body.value,
      unit: req.body.unit,
      recordedAt: req.body.recordedAt,
      metadata: req.body.metadata,
    };
    const activity = await activityService.createActivity(req.user.id, payload);
    return res.status(201).json({
      status: 'success',
      data: activity,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listActivities(req, res, next) {
  try {
    const { userId, type, limit = 50, offset = 0 } = req.query;
    const activities = await activityService.listActivities(req.user, {
      userId,
      type,
      limit: Number(limit),
      offset: Number(offset),
    });
    return res.status(200).json({
      status: 'success',
      data: activities,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getActivity(req, res, next) {
  try {
    const { id } = req.params;
    const activity = await activityService.getActivityById(req.user, id);
    return res.status(200).json({
      status: 'success',
      data: activity,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteActivity(req, res, next) {
  try {
    const { id } = req.params;
    await activityService.deleteActivityById(req.user, id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

