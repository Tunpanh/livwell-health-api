import rateLimit from 'express-rate-limit';

const isTest = process.env.NODE_ENV === 'test';
const limit = (prod) => (isTest ? 10000 : prod);

export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: limit(100),
  standardHeaders: true,
  legacyHeaders: false,
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: limit(5),
  standardHeaders: true,
  legacyHeaders: false,
});

export const activitiesRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: limit(60),
  standardHeaders: true,
  legacyHeaders: false,
});

