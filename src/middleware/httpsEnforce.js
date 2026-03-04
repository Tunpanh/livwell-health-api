import config from '../config/env.js';

export default function httpsEnforce(req, res, next) {
  if (config.NODE_ENV !== 'production') {
    return next();
  }

  const isSecure = req.secure || req.get('x-forwarded-proto') === 'https';
  if (!isSecure) {
    return res.status(426).json({
      status: 'error',
      code: 'HTTPS_REQUIRED',
      message: 'HTTPS is required in production for all API requests.',
    });
  }

  return next();
}

