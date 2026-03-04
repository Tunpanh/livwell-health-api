import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as userRepo from '../repositories/userRepo.js';
import config from '../config/env.js';
import AppError from '../utils/AppError.js';

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

function signAccessToken(user) {
  const payload = {
    sub: user.id,
    role: user.role,
  };
  return jwt.sign(payload, config.JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  });
}

function signRefreshToken(user) {
  const payload = {
    sub: user.id,
    role: user.role,
    type: 'refresh',
    jti: crypto.randomUUID(),
  };
  return jwt.sign(payload, config.JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_TTL_SECONDS,
  });
}

export async function register({ email, password, fullName }) {
  const existing = await userRepo.findByEmail(email);
  if (existing) {
    throw new AppError('Email already registered', 409, 'EMAIL_IN_USE');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date().toISOString();
  const user = {
    id: crypto.randomUUID(),
    email,
    password_hash: passwordHash,
    role: 'user',
    full_name: fullName,
    created_at: now,
    updated_at: now,
  };

  const created = await userRepo.createUser(user);
  const accessToken = signAccessToken(created);
  const refreshToken = signRefreshToken(created);

  return {
    user: {
      id: created.id,
      email: created.email,
      role: created.role,
      fullName: created.full_name,
    },
    tokens: {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    },
  };
}

export async function login({ email, password }) {
  const user = await userRepo.findByEmail(email);
  if (!user) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.full_name,
    },
    tokens: {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    },
  };
}

export async function refresh(refreshToken) {
  if (!refreshToken) {
    throw new AppError('Refresh token required', 400, 'REFRESH_REQUIRED');
  }

  let payload;
  try {
    payload = jwt.verify(refreshToken, config.JWT_REFRESH_SECRET);
  } catch (err) {
    throw new AppError('Invalid or expired refresh token', 401, 'REFRESH_INVALID');
  }

  if (payload.type !== 'refresh') {
    throw new AppError('Invalid token type', 400, 'REFRESH_INVALID');
  }

  const user = await userRepo.findById(payload.sub);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const accessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);

  return {
    tokens: {
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    },
  };
}

